/* eslint-disable react-hooks/purity --
   A real-time game loop reads the clock on a timer by design. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Animated, {
  FadeIn,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'

import { getFeed } from '@/data'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DigSession, GOLD_BOOST, MINES, RISKS, type Mine } from '@/data/dig-engine'
import { LiveDig, digEnabled } from '@/data/dig-live'
import type { PriceFeed } from '@/data/feed'
import { DELAY, type Effect } from '@/features/dig/board-types'
import { BoardHost } from '@/features/dig/board-host'
import { useDigUi } from '@/features/dig/ui-store'
import { practiceScale, TIERS, XP_PER_CHARGE } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { buzz, duckMusic, sfx, startMusic, stopMusic } from '@/features/sound/sound'
import { colors } from '@/theme'
import { Bar, Plate, T, fmt, goReplace } from '@/ui/kit'

const TOP = 52
const BOTTOM = 58
const TOP_P = 104
const BOTTOM_P = 150
const STAKES = [1, 2, 5, 10]
const SHAPES = {
  single: { label: 'Single', cells: [[0, 0]] },
  bar: {
    label: 'Column',
    cells: [
      [0, -1],
      [0, 0],
      [0, 1],
    ],
  },
  cross: {
    label: 'Cross',
    cells: [
      [0, 0],
      [0, 1],
      [0, -1],
      [1, 0],
    ],
  },
} as const
type ShapeId = keyof typeof SHAPES

interface Toast {
  id: number
  text: string
  sub?: string
  color: string
}

/** Practice (a local session on the server's prices) or a real session opened on the setup screen. */
export default function Play() {
  const live = useDigUi((s) => s.live)
  const mineId = useDigUi((s) => s.mineId)
  const practice = useDigUi((s) => s.practice)
  const feed = useMemo(() => getFeed(), [])
  const mine = useMemo(() => MINES.find((m) => m.id === (live ? live.first.mine : mineId)) ?? MINES[0], [live, mineId])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (ready) return
    const check = () => feed.price(mine.coinId) > 0 && setReady(true)
    check()
    const id = setInterval(check, 250)
    return () => clearInterval(id)
  }, [ready, feed, mine])
  const session = useMemo(
    () =>
      live
        ? new LiveDig(live.id, live.token, live.first)
        : ready
          ? new DigSession(mine, feed, Date.now() / 1000, {
              risk: practice?.risk,
              gold: practice?.gold,
              durationSecs: practice?.durationSecs,
            })
          : null,
    [live, ready, mine, feed, practice],
  )
  useEffect(() => {
    startMusic()
    return () => stopMusic()
  }, [])
  useEffect(() => {
    if (!(session instanceof LiveDig)) return
    session.start()
    return () => session.stop()
  }, [session])
  if (!session)
    return (
      <View style={{ flex: 1, backgroundColor: '#06030E', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <ActivityIndicator color={colors.cyan} />
        <T v="small">Loading live prices…</T>
      </View>
    )
  return <Game session={session} mine={mine} feed={feed} />
}

function Game({ session, mine, feed }: { session: DigSession | LiveDig; mine: Mine; feed: PriceFeed }) {
  // The session objects change in place on every tick; the compiler must not cache what is read from them.
  'use no memo'
  const win = useWindowDimensions()
  const inset = useSafeAreaInsets()
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  // Browser preview can report a zero-size window at first render; fall back to the DOM size.
  const W = box?.w || win.width || (typeof window !== 'undefined' ? window.innerWidth : 0)
  const H = box?.h || win.height || (typeof window !== 'undefined' ? window.innerHeight : 0)
  const player = usePlayer()
  const live = session instanceof LiveDig ? session : null
  const practiceRisk = useDigUi((s) => s.practice?.risk)

  const [version, setVersion] = useState(0)
  const [effects, setEffects] = useState<Effect[]>([])
  const [paused, setPaused] = useState(false)
  const [shape, setShape] = useState<ShapeId>('single')
  const [toast, setToast] = useState<Toast | null>(null)
  const statsRef = useRef({
    planted: 0,
    finds: 0,
    net: 0,
    xp: 0,
    gold: 0,
    best: null as string | null,
    startedAt: Date.now(),
  })
  const fxId = useRef(0)
  const lastSample = useRef(0)
  const endedRef = useRef(false)
  const lastTick = useRef(-1)

  // Screen effects: a shake on hits and misses, a flash of colour over the whole board.
  const shake = useSharedValue(0)
  const flash = useSharedValue(0)
  const [flashColor, setFlashColor] = useState<string>(colors.cyan)
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { translateY: shake.value * 0.4 }],
  }))
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }))
  const kick = useCallback(
    (px: number, color?: string, strength = 0.22) => {
      shake.set(
        withSequence(
          withTiming(px, { duration: 40 }),
          withTiming(-px * 0.8, { duration: 50 }),
          withTiming(px * 0.5, { duration: 50 }),
          withTiming(-px * 0.25, { duration: 50 }),
          withTiming(0, { duration: 60 }),
        ),
      )
      if (color) {
        setFlashColor(color)
        flash.set(withSequence(withTiming(strength, { duration: 60 }), withTiming(0, { duration: 420 })))
      }
    },
    [shake, flash],
  )

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now()
    setToast({ ...t, id })
    setTimeout(() => setToast((x) => (x?.id === id ? null : x)), 1600)
  }, [])

  const addEffect = useCallback((e: Omit<Effect, 'id'>) => {
    const id = ++fxId.current
    setEffects((list) => [...list, { ...e, id }])
    setTimeout(() => setEffects((list) => list.filter((x) => x.id !== id)), 1300)
  }, [])

  const tick = useCallback(() => {
    const now = Date.now() / 1000
    const events = session.tick(now, now - DELAY)
    const stats = statsRef.current
    for (const ev of events) {
      const c = ev.charge
      // Real money lives in the vault, not in the phone's practice wallet.
      if (!live) usePlayer.getState().onSettle(c, mine)
      const scale = practiceScale(c.real)
      if (c.state === 'hit' && c.tier && c.payout) {
        const won = c.payout - c.stake
        stats.finds += 1
        stats.net += won
        stats.xp += TIERS[c.tier].xp * scale.xp
        stats.gold += TIERS[c.tier].gold * scale.gold
        if (!stats.best || c.multiplier > Number(stats.best.split('x')[0]))
          stats.best = `${c.multiplier.toFixed(1)}x ${TIERS[c.tier].label}`
        addEffect({ c: c.col, r: c.row, kind: c.gold ? 'gold' : 'hit', text: `+$${fmt(won)}` })
        sfx(c.gold ? 'gold' : 'hit')
        kick(c.gold ? 9 : 5, c.gold ? colors.gold : colors.cyan, c.gold ? 0.3 : 0.16)
        if (c.gold || c.multiplier >= 3) duckMusic()
        if (c.gold)
          pushToast({
            text: 'GOLD VEIN!',
            sub: `${c.multiplier.toFixed(1)}x × ${GOLD_BOOST} · +$${fmt(won)}`,
            color: colors.gold,
          })
        else if (c.multiplier >= 3)
          pushToast({
            text: `${TIERS[c.tier].label.toUpperCase()}!`,
            sub: `${c.multiplier.toFixed(1)}x · +$${fmt(won)}`,
            color: colors.cyan,
          })
      } else {
        stats.net -= c.stake
        addEffect({ c: c.col, r: c.row, kind: 'miss', text: `-$${fmt(c.stake)}` })
        sfx('miss')
        kick(3, colors.loss, 0.08)
        if ((c.missBy ?? 9) <= 1 && !events.some((e) => e.charge.state === 'hit'))
          pushToast({ text: 'SO CLOSE', sub: 'one row off', color: colors.pinkLight })
      }
    }
    // Countdown ticks in the last five seconds.
    const endsAt = live ? live.endsAt : (session as DigSession).endsAt
    const leftNow = Math.ceil(endsAt - now)
    if (leftNow <= 5 && leftNow > 0 && leftNow !== lastTick.current) {
      lastTick.current = leftNow
      sfx('tick')
    }
    const sampled = session.lastSampleAt !== lastSample.current
    lastSample.current = session.lastSampleAt
    if (sampled || events.length || live || Number.isFinite(endsAt)) setVersion((v) => v + 1)
  }, [session, live, mine, addEffect, pushToast, kick])

  useEffect(() => {
    if (paused && !live) return
    const id = setInterval(tick, live ? 250 : 100)
    return () => clearInterval(id)
  }, [tick, paused, live])

  useEffect(() => {
    live?.setOnError((m) => pushToast({ text: 'NOT PLANTED', sub: m, color: colors.loss }))
  }, [live, pushToast])

  const plant = useCallback(
    (col: number, row: number) => {
      if (paused) return
      const st = usePlayer.getState()
      const td = Date.now() / 1000 - DELAY
      const cells = SHAPES[shape].cells.map(([dc, dr]) => [col + dc, row + dr] as const)
      const usable = cells.filter(([c]) => session.canPlant(td, c))
      if (usable.length === 0) {
        buzz('light')
        return pushToast({ text: 'TOO LATE', sub: 'pick a column further ahead', color: colors.muted })
      }
      const stats = statsRef.current
      if (live) {
        if (live.balance < usable.length * st.stake)
          return pushToast({ text: 'NOT ENOUGH IN PLAY', sub: 'lower your stake', color: colors.loss })
        for (const [c, r] of usable) if (live.plant(td, c, r, st.stake)) stats.planted += 1
      } else {
        const cost = usable.length * st.stake
        const free = Math.min(st.freeCharges, usable.length) * st.stake
        if (st.practice < cost - free)
          return pushToast({ text: 'NOT ENOUGH BALANCE', sub: 'top up in Wallet', color: colors.loss })
        for (const [c, r] of usable) {
          const ch = (session as DigSession).plant(td, c, r, st.stake, false)
          if (ch && usePlayer.getState().onPlant(ch)) {
            stats.planted += 1
            stats.xp += XP_PER_CHARGE * practiceScale(false).xp
          } else if (ch) session.charges.pop()
        }
      }
      sfx('plant')
      setVersion((v) => v + 1)
    },
    [paused, shape, session, live, pushToast],
  )

  const finish = () => {
    const stats = statsRef.current
    sfx('end')
    useDigUi.getState().setLive(null)
    useDigUi.getState().setSummary({
      mine: mine.name,
      planted: stats.planted,
      finds: stats.finds,
      net: stats.net,
      xp: Math.round(stats.xp),
      gold: Math.round(stats.gold),
      best: stats.best,
      real: !!live,
      seconds: Math.round((Date.now() - stats.startedAt) / 1000),
      payout: live?.payout,
      deposit: live?.deposit,
      settleSig: live?.settleSig,
    })
    goReplace('/dig/summary')
  }
  const endShift = () => (live ? void live.end() : finish())

  // A real session ends when the vault has paid out: then show the report.
  // A timed practice session ends once the clock is out and its last charges have settled.
  useEffect(() => {
    if (endedRef.current) return
    if (live && live.status === 'settled') {
      endedRef.current = true
      finish()
    } else if (!live) {
      const ds = session as DigSession
      const td = Date.now() / 1000 - DELAY
      if (td >= ds.endsAt && !ds.charges.some((c) => c.state === 'armed')) {
        endedRef.current = true
        setTimeout(finish, 900)
      }
    }
  }, [version]) // eslint-disable-line react-hooks/exhaustive-deps

  const price = session.price
  const move = (price - session.grid.anchor) / session.grid.anchor
  const up = move >= 0
  const balance = live ? `$${fmt(live.shownBalance)}` : `${fmt(player.practice, 0)}`
  const practiceSession = live ? null : (session as DigSession)
  const timed = !!live || Number.isFinite(practiceSession?.endsAt ?? Infinity)
  const left = Math.max(0, Math.ceil((live ? live.endsAt : (practiceSession?.endsAt ?? 0)) - Date.now() / 1000))
  const settling = !!live && (live.ending || left === 0)
  const risk = live ? live.risk : (practiceRisk ?? 'normal')
  const goldOn = live ? live.goldMode : !!practiceSession?.goldMode
  // Held upright: two rows of chips on top, the stake and shape controls stacked at the bottom.
  const portrait = H > W
  const top = portrait ? TOP_P + inset.top : TOP
  const bottom = portrait ? BOTTOM_P + inset.bottom : BOTTOM

  return (
    <View
      style={{ flex: 1, backgroundColor: '#06030E' }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout
        if (width > 0 && height > 0) setBox({ w: width, h: height })
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, shakeStyle]}>
        {W > 0 && H > 0 ? (
          <BoardHost
            session={session}
            width={W}
            height={H}
            top={top}
            bottom={bottom}
            version={version}
            effects={effects}
            onCell={plant}
          />
        ) : null}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: flashColor }, flashStyle]}
      />

      {/* top HUD */}
      {portrait ? (
        <View style={[s.topCol, { top: 8 + inset.top }]} pointerEvents="box-none">
          <View style={s.hudRow} pointerEvents="box-none">
            {live ? null : (
              <Pressable onPress={() => setPaused(true)} style={[s.chip, s.iconChip]}>
                <View style={s.pauseBar} />
                <View style={s.pauseBar} />
              </Pressable>
            )}
            <View style={[s.chip, { borderColor: 'rgba(0,247,255,0.45)' }]}>
              <View style={s.coinDot}>
                <T v="label" color="#04121A" style={{ fontSize: 9 }}>
                  {mine.symbol.slice(0, 1)}
                </T>
              </View>
              <T v="h2" style={{ fontSize: 14 }}>
                {mine.symbol}
              </T>
              <T v="num" style={{ fontSize: 14 }}>
                ${price >= 1 ? fmt(price) : price.toPrecision(3)}
              </T>
              <View style={[s.pill, { backgroundColor: up ? 'rgba(0,247,255,0.16)' : 'rgba(255,59,59,0.18)' }]}>
                <T v="num" style={{ fontSize: 11 }} color={up ? colors.cyan : colors.loss}>
                  {up ? '▲' : '▼'} {Math.abs(move * 100).toFixed(2)}%
                </T>
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <View style={[s.chip, s.balance]}>
              <T v="label" color={colors.pinkLight} style={{ fontSize: 9 }}>
                {live ? 'IN PLAY' : 'PLAY'}
              </T>
              <T v="num" style={{ fontSize: 16 }}>
                {balance}
              </T>
            </View>
          </View>
          <View style={s.hudRow} pointerEvents="box-none">
            <View style={[s.chip, { borderColor: live ? colors.pink : 'rgba(0,247,255,0.35)' }]}>
              <T v="label" color={live ? colors.pinkLight : colors.cyan} style={{ fontSize: 10 }}>
                {live ? (digEnabled() ? 'REAL · DEVNET' : 'DEMO VAULT') : 'PRACTICE'}
              </T>
            </View>
            {timed ? (
              <View
                style={[
                  s.chip,
                  { borderColor: left <= 10 ? colors.loss : 'rgba(255,201,58,0.6)' },
                  left <= 10 && { backgroundColor: 'rgba(255,59,59,0.16)' },
                ]}
              >
                <T v="num" style={{ fontSize: 15 }} color={left <= 10 ? colors.loss : colors.gold}>
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                </T>
              </View>
            ) : null}
            {risk !== 'normal' ? (
              <View style={[s.chip, { borderColor: risk === 'wild' ? colors.pink : 'rgba(0,247,255,0.35)' }]}>
                <T v="label" color={risk === 'wild' ? colors.pinkLight : colors.cyan} style={{ fontSize: 10 }}>
                  {RISKS[risk].label.toUpperCase()}
                </T>
              </View>
            ) : null}
            {goldOn ? (
              <View style={[s.chip, { borderColor: colors.gold, backgroundColor: 'rgba(255,201,58,0.12)' }]}>
                <T v="label" color={colors.gold} style={{ fontSize: 10 }}>
                  GOLD VEIN
                </T>
              </View>
            ) : null}
            {feed.simulated ? (
              <T v="label" color="rgba(232,255,254,0.4)" style={{ fontSize: 9 }}>
                SIMULATED PRICES
              </T>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={s.topRow} pointerEvents="box-none">
          {live ? null : (
            <Pressable onPress={() => setPaused(true)} style={[s.chip, s.iconChip]}>
              <View style={s.pauseBar} />
              <View style={s.pauseBar} />
            </Pressable>
          )}
          <View style={[s.chip, { borderColor: 'rgba(0,247,255,0.45)' }]}>
            <View style={s.coinDot}>
              <T v="label" color="#04121A" style={{ fontSize: 9 }}>
                {mine.symbol.slice(0, 1)}
              </T>
            </View>
            <T v="h2" style={{ fontSize: 14 }}>
              {mine.symbol}
            </T>
            <T v="num" style={{ fontSize: 14 }}>
              ${price >= 1 ? fmt(price) : price.toPrecision(3)}
            </T>
            <View style={[s.pill, { backgroundColor: up ? 'rgba(0,247,255,0.16)' : 'rgba(255,59,59,0.18)' }]}>
              <T v="num" style={{ fontSize: 11 }} color={up ? colors.cyan : colors.loss}>
                {up ? '▲' : '▼'} {Math.abs(move * 100).toFixed(2)}%
              </T>
            </View>
          </View>
          <View style={[s.chip, { borderColor: live ? colors.pink : 'rgba(0,247,255,0.35)' }]}>
            <T v="label" color={live ? colors.pinkLight : colors.cyan} style={{ fontSize: 10 }}>
              {live ? (digEnabled() ? 'REAL · DEVNET' : 'DEMO VAULT') : 'PRACTICE'}
            </T>
          </View>
          {timed ? (
            <View
              style={[
                s.chip,
                { borderColor: left <= 10 ? colors.loss : 'rgba(255,201,58,0.6)' },
                left <= 10 && { backgroundColor: 'rgba(255,59,59,0.16)' },
              ]}
            >
              <T v="num" style={{ fontSize: 15 }} color={left <= 10 ? colors.loss : colors.gold}>
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
              </T>
            </View>
          ) : null}
          {risk !== 'normal' ? (
            <View style={[s.chip, { borderColor: risk === 'wild' ? colors.pink : 'rgba(0,247,255,0.35)' }]}>
              <T v="label" color={risk === 'wild' ? colors.pinkLight : colors.cyan} style={{ fontSize: 10 }}>
                {RISKS[risk].label.toUpperCase()}
              </T>
            </View>
          ) : null}
          {goldOn ? (
            <View style={[s.chip, { borderColor: colors.gold, backgroundColor: 'rgba(255,201,58,0.12)' }]}>
              <T v="label" color={colors.gold} style={{ fontSize: 10 }}>
                GOLD VEIN
              </T>
            </View>
          ) : null}
          {feed.simulated ? (
            <T v="label" color="rgba(232,255,254,0.4)" style={{ fontSize: 9 }}>
              SIMULATED PRICES
            </T>
          ) : null}
          <View style={{ flex: 1 }} />
          <View style={[s.chip, s.balance]}>
            <T v="label" color={colors.pinkLight} style={{ fontSize: 9 }}>
              {live ? 'IN PLAY' : 'PLAY'}
            </T>
            <T v="num" style={{ fontSize: 16 }}>
              {balance}
            </T>
          </View>
        </View>
      )}

      {/* bottom HUD */}
      {portrait ? (
        <View style={[s.bottomCol, { bottom: 10 + inset.bottom }]} pointerEvents="box-none">
          <View style={s.hudRow} pointerEvents="box-none">
            <View style={[s.group, { flex: 1, justifyContent: 'space-between' }]}>
              <T v="label" color="rgba(232,255,254,0.5)" style={{ fontSize: 9, marginRight: 4 }}>
                STAKE
              </T>
              {STAKES.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => player.setStake(n)}
                  style={[s.seg, player.stake === n && s.segOnPink]}
                >
                  <T v="num" style={{ fontSize: 13 }} color={player.stake === n ? '#fff' : 'rgba(232,255,254,0.7)'}>
                    ${n}
                  </T>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={s.hudRow} pointerEvents="box-none">
            <View style={[s.group, { flex: 1, justifyContent: 'space-between' }]}>
              {(Object.keys(SHAPES) as ShapeId[]).map((id) => (
                <Pressable key={id} onPress={() => setShape(id)} style={[s.seg, shape === id && s.segOnCyan]}>
                  <T v="h2" style={{ fontSize: 12 }} color={shape === id ? '#04121A' : 'rgba(232,255,254,0.7)'}>
                    {SHAPES[id].label}
                  </T>
                </Pressable>
              ))}
            </View>
            {!live && player.freeCharges > 0 ? (
              <View style={[s.group, { borderColor: 'rgba(255,201,58,0.6)' }]}>
                <T v="num" style={{ fontSize: 12 }} color={colors.gold}>
                  {player.freeCharges} FREE
                </T>
              </View>
            ) : null}
            {live ? (
              <Pressable
                onPress={endShift}
                disabled={settling}
                style={[s.group, s.cashOut, settling && { opacity: 0.5 }]}
              >
                <T v="h2" style={{ fontSize: 13 }} color="#04121A">
                  {settling ? 'SETTLING…' : 'CASH OUT'}
                </T>
              </Pressable>
            ) : null}
          </View>
          <View style={s.hudRow} pointerEvents="box-none">
            <View style={[s.group, { flex: 1 }]}>
              <T v="label" color={colors.pinkLight} style={{ fontSize: 9 }}>
                STREAK
              </T>
              <View style={{ flex: 1 }}>
                <Bar value={Math.min(player.streak, 5) / 5} color={colors.pink} height={8} />
              </View>
              <T v="num" style={{ fontSize: 12 }}>
                {Math.min(player.streak, 5)}/5
              </T>
            </View>
          </View>
        </View>
      ) : (
        <View style={s.bottomRow} pointerEvents="box-none">
          <View style={s.group}>
            <T v="label" color="rgba(232,255,254,0.5)" style={{ fontSize: 9, marginRight: 4 }}>
              STAKE
            </T>
            {STAKES.map((n) => (
              <Pressable key={n} onPress={() => player.setStake(n)} style={[s.seg, player.stake === n && s.segOnPink]}>
                <T v="num" style={{ fontSize: 13 }} color={player.stake === n ? '#fff' : 'rgba(232,255,254,0.7)'}>
                  ${n}
                </T>
              </Pressable>
            ))}
          </View>
          <View style={s.group}>
            {(Object.keys(SHAPES) as ShapeId[]).map((id) => (
              <Pressable key={id} onPress={() => setShape(id)} style={[s.seg, shape === id && s.segOnCyan]}>
                <T v="h2" style={{ fontSize: 12 }} color={shape === id ? '#04121A' : 'rgba(232,255,254,0.7)'}>
                  {SHAPES[id].label}
                </T>
              </Pressable>
            ))}
          </View>
          {!live && player.freeCharges > 0 ? (
            <View style={[s.group, { borderColor: 'rgba(255,201,58,0.6)' }]}>
              <T v="num" style={{ fontSize: 12 }} color={colors.gold}>
                {player.freeCharges} FREE
              </T>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          {live ? (
            <Pressable
              onPress={endShift}
              disabled={settling}
              style={[s.group, s.cashOut, settling && { opacity: 0.5 }]}
            >
              <T v="h2" style={{ fontSize: 13 }} color="#04121A">
                {settling ? 'SETTLING…' : 'CASH OUT'}
              </T>
            </Pressable>
          ) : null}
          <View style={[s.group, { width: 170 }]}>
            <T v="label" color={colors.pinkLight} style={{ fontSize: 9 }}>
              STREAK
            </T>
            <View style={{ flex: 1 }}>
              <Bar value={Math.min(player.streak, 5) / 5} color={colors.pink} height={8} />
            </View>
            <T v="num" style={{ fontSize: 12 }}>
              {Math.min(player.streak, 5)}/5
            </T>
          </View>
        </View>
      )}

      {toast ? (
        <Animated.View
          key={toast.id}
          entering={ZoomIn.springify().damping(12)}
          exiting={FadeOut.duration(200)}
          style={[s.toastWrap, { top: H * 0.2 }]}
          pointerEvents="none"
        >
          <T v="title" color={toast.color} style={s.toastText}>
            {toast.text}
          </T>
          {toast.sub ? (
            <T v="h2" color="#fff" style={{ fontSize: 15 }}>
              {toast.sub}
            </T>
          ) : null}
        </Animated.View>
      ) : null}

      {!live && timed && left === 0 ? (
        <Animated.View entering={FadeIn} style={s.settleBanner} pointerEvents="none">
          <ActivityIndicator color={colors.cyan} />
          <T v="h2" style={{ fontSize: 14 }}>
            Time is up · waiting for your last charges
          </T>
        </Animated.View>
      ) : null}

      {settling ? (
        <View style={s.settleBanner} pointerEvents="none">
          <ActivityIndicator color={colors.cyan} />
          <T v="h2" style={{ fontSize: 14 }}>
            Time is up · waiting for your last charges, then paying you out on Solana
          </T>
        </View>
      ) : null}

      {paused ? (
        <View style={[StyleSheet.absoluteFill, s.pause]}>
          <T v="title" style={{ fontSize: 34 }}>
            PAUSED
          </T>
          <T v="small">Charges you planted stay live. The price keeps moving.</T>
          <Plate label="Resume" onPress={() => setPaused(false)} style={{ width: 240 }} />
          <Plate label="End shift" kind="ghost" onPress={endShift} style={{ width: 240 }} />
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  topRow: {
    position: 'absolute',
    left: 10,
    right: 10,
    top: 8,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topCol: { position: 'absolute', left: 10, right: 10, top: 8, gap: 8 },
  bottomCol: { position: 'absolute', left: 10, right: 10, bottom: 10, gap: 8 },
  hudRow: { height: 42, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bottomRow: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 8,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(160,140,255,0.3)',
    backgroundColor: 'rgba(14,8,32,0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconChip: { width: 36, paddingHorizontal: 0, justifyContent: 'center', gap: 4 },
  pauseBar: { width: 4, height: 14, borderRadius: 2, backgroundColor: colors.text },
  coinDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  balance: {
    borderColor: colors.pink,
    backgroundColor: 'rgba(255,0,135,0.14)',
    shadowColor: colors.pink,
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  group: {
    height: 42,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(160,140,255,0.3)',
    backgroundColor: 'rgba(14,8,32,0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seg: {
    minWidth: 40,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOnPink: {
    backgroundColor: colors.pink,
    shadowColor: colors.pink,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  segOnCyan: { backgroundColor: colors.cyan },
  cashOut: { backgroundColor: colors.cyan, borderColor: colors.cyan, paddingHorizontal: 16 },
  settleBanner: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 60,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  toastWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  toastText: {
    fontSize: 38,
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 2 },
  },
  pause: { backgroundColor: 'rgba(6,3,14,0.9)', alignItems: 'center', justifyContent: 'center', gap: 10 },
})

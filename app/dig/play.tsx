/* eslint-disable react-hooks/purity, react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization --
   A real-time game loop reads the clock and sets state on a timer by design. */
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Polyline } from 'react-native-svg'

import { art } from '@/art'
import { getFeed } from '@/data'
import { DigSession, MINES, colOf, type Charge } from '@/data/dig-engine'
import { RiderCart } from '@/features/dig/rider-cart'
import { useDigUi } from '@/features/dig/ui-store'
import { practiceScale, TIERS, XP_PER_CHARGE } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { colors } from '@/theme'
import { Bar, Hud, Plate, T, fmt, goReplace } from '@/ui/kit'

const COLS = 5
const ROWS = 5
const TOP_PAD = 54
const BOT_PAD = 62
const SHAPES = {
  single: { label: 'Single', cells: [[0, 0]] },
  bar: {
    label: 'Bar',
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

export default function Play() {
  const win = useWindowDimensions()
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  // Browser preview can report a zero-size window at first render; fall back to the DOM size.
  const W = box?.w || win.width || (typeof window !== 'undefined' ? window.innerWidth : 0)
  const H = box?.h || win.height || (typeof window !== 'undefined' ? window.innerHeight : 0)
  const mineId = useDigUi((s) => s.mineId)
  const mine = useMemo(() => MINES.find((m) => m.id === mineId)!, [mineId])
  const player = usePlayer()
  const feed = useMemo(() => getFeed(), [])
  const nowSecs = () => Date.now() / 1000
  const session = useMemo(() => new DigSession(mine, feed, nowSecs()), [mine, feed])
  const { grid } = session
  const cartX = Math.round(W * 0.2)
  const CELL_W = Math.floor((W - cartX - 14) / COLS)
  const boardH = H - TOP_PAD - BOT_PAD
  const CELL_H = Math.floor(boardH / ROWS)
  const mid = boardH / 2
  const pps = CELL_W / mine.colSecs

  const [now, setNow] = useState(nowSecs())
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
  const [, force] = useState(0)

  const priceRows = (p: number) => (p - grid.anchor) / grid.band
  const xSV = useSharedValue(cartX - (nowSecs() - grid.t0) * pps)
  const priceSV = useSharedValue(0)
  const camSV = useSharedValue(0)
  const centerRef = useRef(0)
  const [centerRow, setCenterRow] = useState(0)

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now()
    setToast({ ...t, id })
    setTimeout(() => setToast((x) => (x?.id === id ? null : x)), 1800)
  }, [])

  const tick = useCallback(() => {
    const t = nowSecs()
    const stats = statsRef.current
    const events = session.tick(t)
    const pr = priceRows(session.price)
    priceSV.value = withTiming(pr, { duration: 1000, easing: Easing.linear })
    if (pr < centerRef.current - 1 || pr >= centerRef.current + 2) {
      centerRef.current = Math.floor(pr)
      setCenterRow(centerRef.current)
      camSV.value = withTiming(centerRef.current, { duration: 600, easing: Easing.out(Easing.cubic) })
    }
    xSV.value = cartX - (t - grid.t0) * pps
    xSV.value = withTiming(cartX - (t + 1 - grid.t0) * pps, { duration: 1000, easing: Easing.linear })
    for (const ev of events) {
      const c = ev.charge
      usePlayer.getState().onSettle(c, mine)
      const scale = practiceScale(c.real)
      if (c.state === 'hit' && c.tier && c.payout) {
        stats.finds += 1
        stats.net += c.payout - c.stake
        stats.xp += TIERS[c.tier].xp * scale.xp
        stats.gold += TIERS[c.tier].gold * scale.gold
        if (!stats.best || c.multiplier > Number(stats.best.split('x')[0]))
          stats.best = `${c.multiplier.toFixed(1)}x ${TIERS[c.tier].label}`
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        pushToast({
          text: `${TIERS[c.tier].label.toUpperCase()} ${c.multiplier.toFixed(2)}x`,
          sub: `+$${fmt(c.payout - c.stake)}`,
          color: colors.cyan,
        })
      } else {
        stats.net -= c.stake
        if ((c.missBy ?? 9) <= 1) pushToast({ text: 'So close', sub: 'one row off', color: colors.pinkLight })
      }
    }
    setNow(t)
    force((n) => n + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  useEffect(() => {
    if (paused) return
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [tick, paused])

  const curCol = colOf(grid, now)

  const plant = (col: number, row: number) => {
    if (paused) return
    const st = usePlayer.getState()
    const cells = SHAPES[shape].cells.map(([dc, dr]) => [col + dc, row + dr] as const)
    const usable = cells.filter(([c]) => session.canPlant(nowSecs(), c))
    if (usable.length === 0) return pushToast({ text: 'Too late', sub: 'that column is closing', color: colors.muted })
    const real = st.mode === 'real'
    const cost = usable.length * st.stake
    const free = !real ? Math.min(st.freeCharges, usable.length) * st.stake : 0
    if ((real ? st.usdc : st.practice) < cost - free)
      return pushToast({ text: 'Not enough balance', sub: 'top up in Wallet', color: colors.loss })
    const stats = statsRef.current
    for (const [c, r] of usable) {
      const ch = session.plant(nowSecs(), c, r, st.stake, real)
      if (ch && usePlayer.getState().onPlant(ch)) {
        stats.planted += 1
        stats.xp += XP_PER_CHARGE * practiceScale(real).xp
      } else if (ch) session.charges.pop()
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    force((n) => n + 1)
  }

  const endShift = () => {
    const stats = statsRef.current
    useDigUi.getState().setSummary({
      mine: mine.name,
      planted: stats.planted,
      finds: stats.finds,
      net: stats.net,
      xp: Math.round(stats.xp),
      gold: Math.round(stats.gold),
      best: stats.best,
      real: player.mode === 'real',
      seconds: Math.round((Date.now() - stats.startedAt) / 1000),
    })
    goReplace('/dig/summary')
  }

  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: xSV.value }, { translateY: mid + CELL_H / 2 + camSV.value * CELL_H }],
  }))
  const CART_W = Math.round(CELL_H * 2.1)
  const cartStyle = useAnimatedStyle(() => ({
    top: TOP_PAD + mid + CELL_H / 2 + (camSV.value - priceSV.value) * CELL_H - CART_W * 0.58,
  }))

  // Rail points in world coordinates.
  const railPts = session.samples.filter((s) => s.t > now - 45)
  const wx = (t: number) => (t - grid.t0) * pps
  const wy = (p: number) => -priceRows(p) * CELL_H
  const rx0 = railPts.length ? wx(railPts[0].t) - 6 : 0
  const ys = railPts.map((s) => wy(s.p))
  const ry0 = (ys.length ? Math.min(...ys) : 0) - 10
  const rh = (ys.length ? Math.max(...ys) : 0) - ry0 + 10
  const rw = railPts.length ? wx(railPts[railPts.length - 1].t) - rx0 + 6 : 1
  const pts = railPts.map((s) => `${wx(s.t) - rx0},${wy(s.p) - ry0}`).join(' ')

  const move = (session.price - grid.anchor) / grid.anchor
  const armed = (c: number, r: number) => session.charges.find((x) => x.col === c && x.row === r && x.state === 'armed')
  const cells: React.ReactNode[] = []
  for (let c = Math.max(0, curCol - 2); c <= curCol + COLS; c++) {
    for (let r = centerRow - 3; r <= centerRow + 3; r++) {
      const open = session.canPlant(now, c)
      const dist = c - curCol
      const m = session.multiplier(now, c, r)
      const a = armed(c, r)
      cells.push(
        <Cell
          key={`${c}:${r}`}
          c={c}
          r={r}
          m={m}
          open={open}
          dist={dist}
          armed={a}
          onPress={plant}
          w={CELL_W}
          h={CELL_H}
        />,
      )
    }
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.bg }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout
        if (width > 0 && height > 0) setBox({ w: width, h: height })
      }}
    >
      <Image source={art.bg} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,7,20,0.5)' }]} pointerEvents="none" />

      <View style={{ position: 'absolute', left: 0, right: 0, top: TOP_PAD, height: boardH, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, worldStyle]}>
          {cells}
          {railPts.length > 1 ? (
            <Svg style={{ position: 'absolute', left: rx0, top: ry0 }} width={rw} height={rh} pointerEvents="none">
              <Polyline points={pts} fill="none" stroke="#05030C" strokeWidth={12} strokeLinejoin="round" />
              <Polyline points={pts} fill="none" stroke="#00F7FF" strokeWidth={2.4} strokeLinejoin="round" />
            </Svg>
          ) : null}
        </Animated.View>
      </View>

      <Animated.View
        style={[{ position: 'absolute', left: cartX - (44 * CART_W) / 132, width: CART_W }, cartStyle]}
        pointerEvents="none"
      >
        <RiderCart id={player.equipped.character} width={CART_W} />
      </Animated.View>

      {/* HUD */}
      <View style={{ position: 'absolute', left: 10, top: 8, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <Hud style={{ height: 36 }}>
          <T v="h2" style={{ fontSize: 13 }}>
            {mine.symbol}
          </T>
          <T v="num" style={{ fontSize: 13 }}>
            ${session.price >= 1 ? fmt(session.price) : session.price.toPrecision(3)}
          </T>
          <T v="small" color={move >= 0 ? colors.cyan : colors.loss}>
            {move >= 0 ? '+' : ''}
            {(move * 100).toFixed(2)}%
          </T>
        </Hud>
        <Hud
          onPress={() => setPaused(true)}
          style={{ width: 36, height: 36, paddingHorizontal: 0, justifyContent: 'center' }}
        >
          <T v="h2">II</T>
        </Hud>
        <Hud style={{ height: 24 }}>
          <T v="label" color={player.mode === 'real' ? colors.pinkLight : colors.cyan}>
            {player.mode === 'real' ? 'REAL · DEVNET' : 'PRACTICE'}
          </T>
        </Hud>
        {feed.simulated ? (
          <Hud style={{ height: 24 }}>
            <T v="label">SIMULATED PRICES</T>
          </Hud>
        ) : null}
      </View>
      <View style={{ position: 'absolute', right: 10, top: 8 }}>
        <Hud style={{ height: 36 }}>
          <T v="num">{player.mode === 'real' ? `$${fmt(player.usdc)}` : `${fmt(player.practice, 0)} play`}</T>
        </Hud>
      </View>

      <View
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Hud style={{ height: 40 }}>
          <T v="label">CHARGE</T>
          {[1, 2, 5, 10].map((n) => (
            <Pressable
              key={n}
              onPress={() => player.setStake(n)}
              style={{
                minWidth: 30,
                height: 28,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: player.stake === n ? colors.pink : 'transparent',
              }}
            >
              <T v="num" style={{ fontSize: 12 }}>
                ${n}
              </T>
            </Pressable>
          ))}
        </Hud>
        <Hud style={{ height: 40 }}>
          {(Object.keys(SHAPES) as ShapeId[]).map((id) => (
            <Pressable
              key={id}
              onPress={() => setShape(id)}
              style={{
                paddingHorizontal: 8,
                height: 28,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: shape === id ? colors.pink : 'transparent',
              }}
            >
              <T v="small" color={colors.text}>
                {SHAPES[id].label}
              </T>
            </Pressable>
          ))}
        </Hud>
        {player.freeCharges > 0 ? (
          <Hud style={{ height: 40 }}>
            <T v="small" color={colors.cyan}>
              {player.freeCharges} free
            </T>
          </Hud>
        ) : null}
        <View style={{ flex: 1 }} />
        <Hud style={{ height: 40, width: 150 }}>
          <T v="label">RUSH</T>
          <View style={{ flex: 1 }}>
            <Bar value={Math.min(player.streak, 5) / 5} color={colors.pink} height={8} />
          </View>
          <T v="num" style={{ fontSize: 11 }}>
            {Math.min(player.streak, 5)}/5
          </T>
        </Hud>
      </View>

      {toast ? (
        <View
          style={{ position: 'absolute', left: 0, right: 0, top: H * 0.22, alignItems: 'center' }}
          pointerEvents="none"
        >
          <T v="h1" color={toast.color} style={{ fontSize: 30 }}>
            {toast.text}
          </T>
          {toast.sub ? (
            <T v="h2" color={toast.color}>
              {toast.sub}
            </T>
          ) : null}
        </View>
      ) : null}

      {paused ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(10,7,20,0.88)', alignItems: 'center', justifyContent: 'center', gap: 10 },
          ]}
        >
          <T v="h1">Paused</T>
          <T v="small">Charges planted stay armed. The price keeps moving.</T>
          <Plate label="Resume" onPress={() => setPaused(false)} style={{ width: 240 }} />
          <Plate label="End shift" kind="ghost" onPress={endShift} style={{ width: 240 }} />
        </View>
      ) : null}
    </View>
  )
}

function Cell({
  c,
  r,
  m,
  open,
  dist,
  armed,
  onPress,
  w,
  h,
}: {
  c: number
  r: number
  m: number
  open: boolean
  dist: number
  armed?: Charge
  onPress: (c: number, r: number) => void
  w: number
  h: number
}) {
  const src = m >= 25 ? art.geode : m >= 4 ? art.veins : art.rock
  const labelOpacity = armed ? 1 : dist < 0 ? 0.3 : 1
  return (
    <Pressable
      onPress={() => onPress(c, r)}
      style={{
        position: 'absolute',
        left: c * w + 3,
        top: -(r + 1) * h + 3,
        width: w - 6,
        height: h - 6,
        opacity: dist < 0 ? 0.35 : open ? 1 : 0.55,
      }}
    >
      <Image source={src} style={StyleSheet.absoluteFill} contentFit="fill" />
      {armed ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: 6, borderWidth: 2, borderColor: colors.pink, backgroundColor: 'rgba(255,0,135,0.25)' },
          ]}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        {armed ? (
          <T v="num" style={{ fontSize: 15 }} color="#fff">
            ${armed.stake} · {armed.multiplier.toFixed(1)}x
          </T>
        ) : (
          <T v="num" style={{ fontSize: 17, opacity: labelOpacity }} color="#fff">
            {m >= 10 ? Math.round(m) : m.toFixed(1)}x
          </T>
        )}
      </View>
    </Pressable>
  )
}

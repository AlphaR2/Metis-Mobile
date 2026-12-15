import { Base64 } from 'js-base64'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ActivityIndicator, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { GOLD_BOOST, RISKS, type Risk } from '@/data/dig-engine'
import { digApi, digEnabled, type DigConfig } from '@/data/dig-live'
import { MOCK_WALLET } from '@/data/dig-mock'
import { useDigUi } from '@/features/dig/ui-store'
import { sfx } from '@/features/sound/sound'
import { usePlayer } from '@/features/player/store'
import { colors } from '@/theme'
import { Plate, T, fmt, go } from '@/ui/kit'

const DEPOSITS = [5, 10, 25, 50]

type Step = 'idle' | 'faucet' | 'prepare' | 'sign' | 'open'
const STEP_TEXT: Record<Step, string> = {
  idle: '',
  faucet: 'Getting test money…',
  prepare: 'Preparing your session…',
  sign: 'Approve the deposit in your wallet…',
  open: 'Opening your session on Solana…',
}

const minutes = (s: number) => (s < 60 ? `${s} sec` : `${s / 60} min`)
const priceText = (p: number | null) => (p == null ? '…' : p >= 1 ? `$${fmt(p)}` : `$${p.toPrecision(3)}`)

/**
 * The play modal: token, time, risk, the Gold vein spice, then play. Practice starts a local timed session;
 * real money deposits into the vault first (wallet, or on a local test chain a throwaway test wallet).
 */
export function PlayModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const player = usePlayer()
  const real = player.mode === 'real'
  const wallet = useSeekerWallet()
  const ui = useDigUi()
  const demo = !digEnabled()
  const dims = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [cfg, setCfg] = useState<DigConfig | null>(null)
  const [deposit, setDeposit] = useState(10)
  const [testWallet, setTestWallet] = useState<string | null>(null)
  const [bal, setBal] = useState<{ sol: number; usdc: number } | null>(null)
  const [step, setStep] = useState<Step>('idle')
  const [error, setError] = useState<string | null>(null)
  const connected = wallet.account?.address ? String(wallet.account.address) : ''
  const address = demo ? MOCK_WALLET : connected || testWallet || ''

  useEffect(() => {
    if (!visible) return
    let alive = true
    const load = () =>
      digApi
        .config()
        .then((c) => alive && setCfg(c))
        .catch((e: Error) => alive && setError(e.message))
    void load()
    const id = setInterval(load, 3000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [visible])

  const refreshBalance = useCallback(() => {
    if (!address || !real) return
    digApi
      .wallet(address)
      .then(setBal)
      .catch(() => {})
  }, [address, real])
  useEffect(refreshBalance, [refreshBalance, visible])

  const durations = cfg?.durations ?? []
  const duration =
    ui.durationSecs && durations.includes(ui.durationSecs) ? ui.durationSecs : (durations[1] ?? durations[0] ?? null)
  const deposits = DEPOSITS.filter(
    (d) => (cfg?.minDeposit == null || d >= cfg.minDeposit) && (cfg?.maxDeposit == null || d <= cfg.maxDeposit),
  )
  const busy = step !== 'idle'
  const ready = !!cfg?.houseReady && !cfg.paused
  const enough = bal != null && bal.usdc >= deposit
  const mine = cfg?.mines.find((m) => m.id === ui.mineId)

  const fail = (e: unknown) => {
    const msg = e instanceof Error ? e.message : String(e)
    // The server no longer knows this test wallet: offer to make a new one.
    if (/unknown test wallet/i.test(msg)) setTestWallet(null)
    setError(msg)
    sfx('error')
  }

  const connect = async () => {
    setError(null)
    try {
      await wallet.connect()
    } catch (e) {
      fail(e instanceof Error ? e : new Error('Could not reach the wallet.'))
    }
  }

  const useTestWallet = async () => {
    setError(null)
    try {
      setTestWallet((await digApi.devWallet()).address)
    } catch (e) {
      fail(e)
    }
  }

  const faucet = async () => {
    setError(null)
    setStep('faucet')
    try {
      await digApi.faucet(address)
      sfx('coin')
      refreshBalance()
    } catch (e) {
      fail(e)
    } finally {
      setStep('idle')
    }
  }

  const startPractice = () => {
    if (!duration) return
    ui.setLive(null)
    ui.setPractice({ durationSecs: duration, risk: ui.risk, gold: ui.gold })
    sfx('start')
    onClose()
    go('/dig/play')
  }

  const startReal = async () => {
    if (!duration) return
    setError(null)
    try {
      setStep('prepare')
      const created = await digApi.create(address, ui.mineId, duration, deposit, { risk: ui.risk, gold: ui.gold })
      let tx = ''
      if (!demo && !connected && testWallet) {
        tx = (await digApi.devSign(testWallet, created.tx)).tx
      } else if (!demo) {
        setStep('sign')
        tx = Base64.fromUint8Array(await wallet.signRaw(Base64.toUint8Array(created.tx)))
      }
      setStep('open')
      const view = await digApi.submit(created.id, created.token, tx)
      if (view.status !== 'live') throw new Error('The session did not open. Nothing was taken; try again.')
      ui.setPractice(null)
      ui.setLive({ id: created.id, token: created.token, first: view })
      sfx('start')
      onClose()
      go('/dig/play')
    } catch (e) {
      fail(e)
    } finally {
      setStep('idle')
    }
  }

  // Full screen at any size: everything is laid out with flex, and type and control heights scale with the
  // screen height, so nothing overflows or scrolls on small or large phones.
  const k = Math.min(Math.max(dims.height / 400, 0.78), 1.35)
  const f = (n: number) => Math.round(n * k)
  const compact = dims.height < 340
  const ctl = { height: f(34) }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['landscape']}
      onRequestClose={onClose}
    >
      <Animated.View entering={FadeIn.duration(180)} style={s.screen}>
        <View
          pointerEvents="none"
          style={[s.glow, { borderColor: real ? 'rgba(255,0,135,0.45)' : 'rgba(0,247,255,0.35)' }]}
        />
        <View
          style={{
            flex: 1,
            paddingTop: Math.max(insets.top, f(10)),
            paddingBottom: Math.max(insets.bottom, f(10)),
            paddingLeft: Math.max(insets.left, f(18)),
            paddingRight: Math.max(insets.right, f(18)),
            gap: f(10),
          }}
        >
          {/* header */}
          <View style={[s.head, { height: f(38) }]}>
            <T v="title" style={{ fontSize: f(22), letterSpacing: 3 }} color={real ? colors.pink : colors.cyan}>
              {real ? 'PLAY FOR REAL' : 'PRACTICE'}
            </T>
            <View style={s.modeSwitch}>
              {(['practice', 'real'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    sfx('tap')
                    player.setMode(m)
                  }}
                  style={[s.modeBtn, { height: f(30) }, player.mode === m && (m === 'real' ? s.onPink : s.onCyan)]}
                >
                  <T
                    v="h2"
                    style={{ fontSize: f(12) }}
                    color={player.mode === m ? (m === 'real' ? '#fff' : '#04121A') : colors.muted}
                  >
                    {m === 'practice' ? 'Practice' : 'Real money'}
                  </T>
                </Pressable>
              ))}
            </View>
            <View style={{ flex: 1 }} />
            {real ? (
              <T v="label" color={colors.cyan} style={{ fontSize: f(9) }} numberOfLines={1}>
                {demo ? 'DEMO · PRETEND MONEY' : `${(cfg?.net ?? '…').toUpperCase()} · TEST MONEY`}
              </T>
            ) : null}
            <Pressable
              onPress={onClose}
              disabled={busy}
              hitSlop={10}
              style={[s.close, { width: f(34), height: f(34) }]}
            >
              <T v="h2" style={{ fontSize: f(15) }} color={colors.muted}>
                ✕
              </T>
            </Pressable>
          </View>

          <View style={{ flex: 1, flexDirection: 'row', gap: f(14), minHeight: 0 }}>
            {/* choices */}
            <View style={{ flex: 1.6, justifyContent: 'space-between', minHeight: 0 }}>
              <Section label="TOKEN" f={f}>
                {(cfg?.mines ?? []).map((m) => {
                  const on = ui.mineId === m.id
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        sfx('tap')
                        ui.setMine(m.id)
                      }}
                      style={[s.cell, { height: f(compact ? 50 : 58) }, on && s.cellPink]}
                    >
                      <T v="h2" style={{ fontSize: f(15) }} numberOfLines={1}>
                        {m.symbol}
                      </T>
                      <T v="num" style={{ fontSize: f(10) }} color={colors.muted} numberOfLines={1}>
                        {priceText(m.price)}
                      </T>
                      {compact ? null : (
                        <T v="label" style={{ fontSize: f(8) }} color={on ? colors.pinkLight : colors.faint}>
                          {m.colSecs}s ROCK
                        </T>
                      )}
                    </Pressable>
                  )
                })}
                {!cfg ? <ActivityIndicator color={colors.cyan} /> : null}
              </Section>

              <Section label="TIME" f={f}>
                {durations.map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => {
                      sfx('tap')
                      ui.setChoice({ durationSecs: d })
                    }}
                    style={[s.cell, ctl, duration === d && s.onCyan]}
                  >
                    <T v="h2" style={{ fontSize: f(13) }} color={duration === d ? '#04121A' : colors.text}>
                      {minutes(d)}
                    </T>
                  </Pressable>
                ))}
              </Section>

              <Section label="RISK" f={f}>
                {(Object.keys(RISKS) as Risk[]).map((r) => {
                  const on = ui.risk === r
                  const wild = r === 'wild'
                  return (
                    <Pressable
                      key={r}
                      onPress={() => {
                        sfx('tap')
                        ui.setChoice({ risk: r })
                      }}
                      style={[
                        s.cell,
                        { height: f(compact ? 36 : 48), alignItems: 'flex-start', paddingHorizontal: f(10) },
                        on && (wild ? s.onPink : s.onCyan),
                      ]}
                    >
                      <T v="h2" style={{ fontSize: f(13) }} color={on ? (wild ? '#fff' : '#04121A') : colors.text}>
                        {RISKS[r].label}
                      </T>
                      {compact ? null : (
                        <T
                          v="small"
                          style={{ fontSize: f(9) }}
                          numberOfLines={1}
                          color={on ? (wild ? '#FFE3F0' : '#0B3A40') : colors.faint}
                        >
                          {RISKS[r].blurb}
                        </T>
                      )}
                    </Pressable>
                  )
                })}
              </Section>

              <Pressable
                onPress={() => {
                  sfx(ui.gold ? 'tap' : 'gold')
                  ui.setChoice({ gold: !ui.gold })
                }}
                style={[s.spice, { paddingVertical: f(compact ? 6 : 9) }, ui.gold && s.spiceOn]}
              >
                <View
                  style={[
                    s.check,
                    { width: f(22), height: f(22) },
                    ui.gold && { backgroundColor: colors.gold, borderColor: colors.gold },
                  ]}
                >
                  {ui.gold ? (
                    <T v="h2" style={{ fontSize: f(12) }} color="#1A1200">
                      ✓
                    </T>
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <T v="h2" style={{ fontSize: f(13) }} color={ui.gold ? colors.gold : colors.text}>
                    GOLD VEIN
                  </T>
                  <T v="small" style={{ fontSize: f(10) }} color={colors.muted} numberOfLines={compact ? 1 : 2}>
                    One cell in every column turns gold. Hit it and the win is {GOLD_BOOST}x. Other wins are 12.5%
                    smaller.
                  </T>
                </View>
              </Pressable>
            </View>

            {/* summary and start */}
            <View style={[s.side, { padding: f(12) }]}>
              <View style={{ gap: f(2) }}>
                <Line f={f} k="Token" v={mine ? `${mine.symbol} · ${priceText(mine.price)}` : '…'} />
                <Line f={f} k="Time" v={duration ? minutes(duration) : '…'} />
                <Line
                  f={f}
                  k="Risk"
                  v={RISKS[ui.risk].label}
                  color={ui.risk === 'wild' ? colors.pinkLight : undefined}
                />
                <Line f={f} k="Gold vein" v={ui.gold ? 'on' : 'off'} color={ui.gold ? colors.gold : colors.muted} />
              </View>

              <View style={{ gap: f(7) }}>
                {!real ? (
                  <>
                    <T v="small" style={{ fontSize: f(11) }} color={colors.muted}>
                      Play money, live prices. Nothing to deposit.
                    </T>
                    <Plate label="START" onPress={startPractice} disabled={!duration} style={{ minHeight: f(44) }} />
                  </>
                ) : !address ? (
                  <>
                    <T v="small" style={{ fontSize: f(11) }} color={colors.muted}>
                      {cfg?.net === 'local' ? 'Local test money' : 'Devnet test money'}. Metis pays the network fees, so
                      you need no SOL.
                    </T>
                    <Plate label="Connect wallet" onPress={connect} style={{ minHeight: f(44) }} />
                    {cfg?.devWallet ? (
                      <Plate
                        label="Use test wallet (local)"
                        kind="ghost"
                        onPress={useTestWallet}
                        style={{ minHeight: f(38) }}
                      />
                    ) : null}
                  </>
                ) : (
                  <>
                    <View style={s.balRow}>
                      <T v="label" color={colors.muted} style={{ fontSize: f(9) }}>
                        {demo ? 'DEMO WALLET' : !connected && testWallet ? 'TEST WALLET' : 'WALLET'}
                      </T>
                      <T v="num" style={{ fontSize: f(15) }}>
                        {bal == null ? '…' : `${fmt(bal.usdc)} eUSDC`}
                      </T>
                    </View>
                    <View style={{ flexDirection: 'row', gap: f(6) }}>
                      {deposits.map((d) => (
                        <Pressable
                          key={d}
                          onPress={() => {
                            sfx('tap')
                            setDeposit(d)
                          }}
                          style={[s.cell, { height: f(32) }, deposit === d && s.onPink]}
                        >
                          <T v="num" style={{ fontSize: f(12) }} color={deposit === d ? '#fff' : colors.text}>
                            ${d}
                          </T>
                        </Pressable>
                      ))}
                    </View>
                    {cfg?.faucet && !enough ? (
                      <Plate
                        label="Get test money"
                        kind="ghost"
                        onPress={faucet}
                        disabled={busy}
                        style={{ minHeight: f(36) }}
                      />
                    ) : null}
                    <Plate
                      label={busy ? STEP_TEXT[step] : `DEPOSIT $${deposit} & DIG`}
                      onPress={startReal}
                      disabled={busy || !ready || !enough || !duration}
                      icon={busy ? <ActivityIndicator color={colors.onPink} /> : undefined}
                      style={{ minHeight: f(44) }}
                    />
                    {!ready && cfg ? (
                      <T v="small" style={{ fontSize: f(10) }} color={colors.pinkLight}>
                        {cfg.paused ? 'Real Dig is paused right now.' : 'The vault is not set up on this network yet.'}
                      </T>
                    ) : null}
                  </>
                )}
                {error ? (
                  <T v="small" style={{ fontSize: f(10) }} color={colors.loss} numberOfLines={2}>
                    {error}
                  </T>
                ) : null}
              </View>

              <View style={s.foot}>
                <T v="label" color={colors.faint} style={{ fontSize: f(8) }} numberOfLines={1}>
                  {real && address && cfg?.maxWinMultiple ? `MOST YOU CAN WIN $${deposit * cfg.maxWinMultiple}` : ''}
                </T>
                <T v="label" color={colors.faint} style={{ fontSize: f(8) }} numberOfLines={1}>
                  {cfg?.attribution?.toUpperCase() ?? ''}
                </T>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>
    </Modal>
  )
}

function Section({ label, f, children }: { label: string; f: (n: number) => number; children: ReactNode }) {
  return (
    <View style={{ gap: f(5) }}>
      <T v="label" color={colors.muted} style={{ fontSize: f(9), letterSpacing: 2 }}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', gap: f(7) }}>{children}</View>
    </View>
  )
}

function Line({ k, v, color, f }: { k: string; v: string; color?: string; f: (n: number) => number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <T v="small" style={{ fontSize: f(11) }} color={colors.muted}>
        {k}
      </T>
      <T v="small" style={{ fontSize: f(11) }} color={color ?? colors.text} numberOfLines={1}>
        {v}
      </T>
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, width: '100%', height: '100%', backgroundColor: '#0A0714' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 1.5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modeSwitch: {
    flexDirection: 'row',
    padding: 3,
    gap: 3,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: colors.line,
  },
  modeBtn: { paddingHorizontal: 12, borderRadius: 9, justifyContent: 'center' },
  close: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  cell: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(160,140,255,0.3)',
    backgroundColor: 'rgba(20,12,40,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellPink: { borderColor: colors.pink, backgroundColor: 'rgba(255,0,135,0.18)' },
  onCyan: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  onPink: { backgroundColor: colors.pink, borderColor: colors.pink },
  spice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,201,58,0.35)',
    backgroundColor: 'rgba(255,201,58,0.05)',
  },
  spiceOn: { borderColor: colors.gold, backgroundColor: 'rgba(255,201,58,0.14)' },
  check: {
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,201,58,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: {
    flex: 1,
    minHeight: 0,
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  balRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  foot: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
})

import { Image } from 'expo-image'
import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, useWindowDimensions, View } from 'react-native'

import { art } from '@/art'
import { appConfigured } from '@/features/app/config'
import { useCreateMatch, useFaucet, useFixtures, useFunds, useMatch, useWalletAddress } from '@/features/app/hooks'
import { Badge, Section, Shade, Spark, priceText, useHistory } from '@/features/app/look'
import { useBusy } from '@/features/app/notice'
import { BetsCard, Note, errText } from '@/features/app/parts'
import { useRecent, type RecentMatch } from '@/features/app/store'
import { usd } from '@/features/app/money'
import { colors } from '@/theme'
import { Card, Plate, T, go } from '@/ui/kit'

const COINS: [string, string][] = [
  ['solana', 'SOL'],
  ['bitcoin', 'BTC'],
  ['bonk', 'BONK'],
  ['pump-fun', 'PUMP'],
]

/** Balance on top of the stadium picture; connecting lives in the header's wallet button. */
function Hero() {
  const wallet = useWalletAddress()
  const funds = useFunds(wallet)
  const faucet = useFaucet(wallet)
  useBusy(faucet.isPending, 'Sending test money to your wallet…')
  return (
    <View style={hero}>
      <Image source={art.stadium} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
      <Shade from={0.15} to={0.95} />
      <View style={{ padding: 18, gap: 4 }}>
        <T v="label" color={colors.soft} style={{ fontSize: 11 }}>
          {wallet ? 'TEST BALANCE · SOLANA DEVNET' : 'SOLANA DEVNET'}
        </T>
        {wallet ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T v="title" style={{ fontSize: 38, lineHeight: 44 }}>
                {funds.data ? usd(funds.data.usdc) : '…'}
              </T>
              <T v="h2" color={colors.cyan}>
                eUSDC
              </T>
            </View>
            <T v="body" color={colors.soft}>
              {funds.data ? `${funds.data.sol.toFixed(3)} SOL for fees` : 'Reading your wallet'}
            </T>
          </>
        ) : (
          <>
            <T v="h1" style={{ fontSize: 28, lineHeight: 32 }}>
              Make the call.
            </T>
            <T v="body" color={colors.soft}>
              Back a side on a real football market. Your wallet signs, Solana settles.
            </T>
          </>
        )}
        {faucet.isSuccess ? <Note tone="good">Test money sent. It lands in a few seconds.</Note> : null}
        {faucet.error ? <Note tone="bad">{errText(faucet.error)}</Note> : null}
        {wallet ? (
          <Plate
            label={faucet.isPending ? 'Sending' : 'Get test money'}
            disabled={faucet.isPending}
            onPress={() => faucet.mutate()}
            style={{ marginTop: 10 }}
          />
        ) : null}
      </View>
    </View>
  )
}

function stageLook(stage: string, left: number) {
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  switch (stage) {
    case 'creating':
      return { chip: 'OPENING', color: colors.cyan, sub: 'Putting the market on Solana' }
    case 'matching':
      return { chip: 'POOL OPEN', color: colors.cyan, sub: `Kickoff in ${clock}` }
    case 'live':
      return { chip: 'LIVE', color: colors.pinkLight, sub: `${clock} of betting left` }
    case 'result':
    case 'settling':
      return { chip: 'RESULT IN', color: colors.gold, sub: 'The oracle is settling it' }
    case 'settled':
      return { chip: 'SETTLED', color: colors.soft, sub: 'Paid out on Solana' }
    default:
      return { chip: stage.toUpperCase(), color: colors.loss, sub: 'This one did not open' }
  }
}

/** A match this phone opened, with its live stage. */
function MatchSlide({ m, width }: { m: RecentMatch; width: number }) {
  const q = useMatch(m.id)
  const d = q.data
  const left = d ? Math.max(0, Math.round((d.stage === 'live' ? d.liveEndsAt : d.kickoff) - d.now)) : 0
  const look = d ? stageLook(d.stage, left) : { chip: 'LOADING', color: colors.soft, sub: '' }
  const pool = d?.crowd.reduce((a, c) => a + c.usdc, 0) ?? 0
  return (
    <Slide width={width} onPress={() => go(`/match?id=${encodeURIComponent(m.id)}`)}>
      <SlideTop chip={look.chip} color={look.color} right={look.sub} />
      <Teams home={m.home} away={m.away} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
        <T v="small" style={{ flex: 1 }}>
          {d ? `${d.crowd.length} backers · ${usd(pool)} in the pool` : ' '}
        </T>
        <SmallBtn label="Open" onPress={() => go(`/match?id=${encodeURIComponent(m.id)}`)} />
      </View>
    </Slide>
  )
}

/** A real fixture from the data feed: open its market on devnet. The oracle settles it from the real result. */
function FixtureSlide({
  f,
  width,
  busy,
  onOpen,
}: {
  f: { id: string; home: string; away: string; competition?: string; date?: string; homeCrest?: string; awayCrest?: string }
  width: number
  busy: boolean
  onOpen: () => void
}) {
  return (
    <Slide width={width} onPress={onOpen}>
      <SlideTop chip={(f.competition ?? 'Football').toUpperCase()} color={colors.cyan} right="Real result" />
      <Teams home={f.home} away={f.away} homeCrest={f.homeCrest} awayCrest={f.awayCrest} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
        <T v="small" style={{ flex: 1 }}>
          {playedText(f.date)}
        </T>
        <SmallBtn label={busy ? 'Opening' : 'Open market'} onPress={onOpen} busy={busy} />
      </View>
    </Slide>
  )
}

/** A real result is a finished match replayed: say when it was played, so it never looks out of date by accident. */
function playedText(date?: string) {
  const d = date ? new Date(date) : null
  if (!d || Number.isNaN(d.getTime())) return 'Settled by the Metis oracle'
  const day = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()
  const days = Math.round((day(new Date()) - day(d)) / 86_400_000)
  const when =
    days <= 0
      ? 'today'
      : days === 1
        ? 'yesterday'
        : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return `Played ${when}, real result replayed`
}

function Slide({ width, onPress, children }: { width: number; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[slide, { width }]}>
      <Image source={art.ball} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
      <Shade from={0.55} to={0.95} />
      <View style={{ padding: 16 }}>{children}</View>
    </Pressable>
  )
}

function SlideTop({ chip: label, color, right }: { chip: string; color: string; right: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, backgroundColor: 'rgba(10,7,20,0.7)' }}>
        <T v="label" color={color} style={{ fontSize: 10 }} numberOfLines={1}>
          {label}
        </T>
      </View>
      <View style={{ flex: 1 }} />
      <T v="small" color={colors.soft}>
        {right}
      </T>
    </View>
  )
}

function Teams({
  home,
  away,
  homeCrest,
  awayCrest,
}: {
  home: string
  away: string
  homeCrest?: string
  awayCrest?: string
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, gap: 8 }}>
      <View style={{ flex: 1, alignItems: 'flex-start', gap: 8 }}>
        <Badge name={home} size={40} crest={homeCrest} />
        <T v="h2" style={{ fontSize: 17 }} numberOfLines={1}>
          {home}
        </T>
      </View>
      <T v="h2" color={colors.muted}>
        v
      </T>
      <View style={{ flex: 1, alignItems: 'flex-end', gap: 8 }}>
        <Badge name={away} size={40} crest={awayCrest} />
        <T v="h2" style={{ fontSize: 17, textAlign: 'right' }} numberOfLines={1}>
          {away}
        </T>
      </View>
    </View>
  )
}

function SmallBtn({ label, onPress, busy }: { label: string; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={[smallBtn, busy && { opacity: 0.6 }]}>
      {busy ? <ActivityIndicator size="small" color={colors.onPrimary} /> : null}
      <T v="h2" color={colors.onPrimary} style={{ fontSize: 14 }}>
        {label}
      </T>
    </Pressable>
  )
}

/** The carousel: matches this phone opened, then real fixtures waiting for a market. */
function Oracle() {
  const { width: W } = useWindowDimensions()
  const cardW = W - 32
  const fx = useFixtures()
  const create = useCreateMatch()
  useBusy(create.isPending, 'Opening the market on Solana devnet…')
  const recent = useRecent()
  const [opening, setOpening] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [openedAt] = useState(() => Date.now())
  const open = (mode: 'real' | 'mock', fixture?: string) => {
    setOpening(fixture ?? mode)
    create.mutate(
      { mode, fixture },
      {
        onSuccess: (m) => {
          recent.add({ id: m.id, home: m.home, away: m.away, at: Date.now() })
          go(`/match?id=${encodeURIComponent(m.id)}`)
        },
        onSettled: () => setOpening(null),
      },
    )
  }
  const mine = recent.list.filter((m) => openedAt - m.at < 30 * 60_000).slice(0, 3)
  const real = (fx.data?.real ?? []).slice(0, 8)
  const count = mine.length + real.length
  return (
    <>
      <Section
        title="Live from the oracle"
        dot={colors.pink}
        right={
          <T v="small" color={colors.cyan}>
            {count ? `${page + 1} of ${count}` : ''}
          </T>
        }
      />
      {fx.isPending && !mine.length ? (
        <View style={[slide, { width: cardW, alignItems: 'center', justifyContent: 'center' }]}>
          <ActivityIndicator color={colors.cyan} />
        </View>
      ) : null}
      {fx.error ? <Note tone="bad">{errText(fx.error)}</Note> : null}
      {create.error ? <Note tone="bad">{errText(create.error)}</Note> : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + 12}
        decelerationRate="fast"
        contentContainerStyle={{ gap: 12, paddingRight: 16 }}
        style={{ marginHorizontal: -16, paddingLeft: 16 }}
        scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.max(0, Math.round(e.nativeEvent.contentOffset.x / (cardW + 12))))}
      >
        {mine.map((m) => (
          <MatchSlide key={m.id} m={m} width={cardW} />
        ))}
        {real.map((f) => (
          <FixtureSlide
            key={f.id}
            f={f}
            width={cardW}
            busy={opening === f.id}
            onOpen={() => !opening && open('real', f.id)}
          />
        ))}
      </ScrollView>
      {count > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {Array.from({ length: Math.min(count, 10) }, (_, i) => (
            <View
              key={i}
              style={{
                width: i === page ? 18 : 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: i === page ? colors.text : colors.lineStrong,
              }}
            />
          ))}
        </View>
      ) : null}
      <Pressable onPress={() => !opening && open('mock')} style={practice}>
        <View style={{ flex: 1 }}>
          <T v="h2">Quick practice match</T>
          <T v="small">Made up teams, result in about eight minutes. Same wallet, same flow.</T>
        </View>
        {opening === 'mock' ? (
          <ActivityIndicator color={colors.cyan} />
        ) : (
          <T v="h2" color={colors.cyan}>
            Start
          </T>
        )}
      </Pressable>
    </>
  )
}

function Coin({ id, sym, width }: { id: string; sym: string; width: number }) {
  const h = useHistory(id)
  const p = h[h.length - 1] ?? 0
  const ch = h.length > 1 ? (p - h[0]) / h[0] : 0
  const color = ch < 0 ? colors.pinkLight : colors.cyan
  return (
    <Pressable onPress={() => go('/games')} style={[coin, { width }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T v="h2" style={{ flex: 1 }}>
          {sym}
        </T>
        <T v="small" color={color}>
          {h.length > 1 ? `${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(2)}%` : 'live'}
        </T>
      </View>
      <View style={{ marginVertical: 8 }}>
        <Spark data={h} width={width - 28} height={36} color={color} />
      </View>
      <T v="num" style={{ fontSize: 15 }}>
        {priceText(p)}
      </T>
    </Pressable>
  )
}

function Coins() {
  const { width: W } = useWindowDimensions()
  const w = Math.floor((W - 32 - 10) / 2)
  return (
    <>
      <Section title="Markets" right={<T v="small">Data by CoinGecko</T>} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {COINS.map(([id, sym]) => (
          <Coin key={id} id={id} sym={sym} width={w} />
        ))}
      </View>
      <T v="small" style={{ marginTop: 8 }}>
        Live prices from the CoinGecko on-chain trade stream. Play them in Dig on the Game tab.
      </T>
    </>
  )
}

function Bets() {
  const wallet = useWalletAddress()
  if (wallet) return <BetsCard />
  return (
    <Card>
      <T v="body" color={colors.soft}>
        Connect a wallet from the top of the screen to see your bets here.
      </T>
    </Card>
  )
}

/** The App tab landing: balance, live markets from the oracle, coin prices, your bets. */
export default function Markets() {
  if (!appConfigured) {
    return (
      <Card>
        <T v="h2">Not connected</T>
        <T v="small">This build has no server address, so the App tab is off. The Game tab still works.</T>
      </Card>
    )
  }
  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <Hero />
        <Oracle />
        <Coins />
        <Section title="Your bets" />
        <Bets />
      </ScrollView>
    </>
  )
}

const hero = {
  borderRadius: 24,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  minHeight: 220,
  justifyContent: 'flex-end' as const,
  backgroundColor: colors.card,
}
const slide = {
  height: 196,
  borderRadius: 20,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  backgroundColor: colors.card,
}
const smallBtn = {
  height: 40,
  paddingHorizontal: 16,
  borderRadius: 13,
  backgroundColor: colors.primary,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
}
const practice = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 12,
  marginTop: 14,
  padding: 16,
  borderRadius: 18,
  backgroundColor: colors.card,
  borderWidth: 1,
  borderColor: colors.line,
}
const coin = {
  padding: 14,
  borderRadius: 18,
  backgroundColor: colors.card,
  borderWidth: 1,
  borderColor: colors.line,
}

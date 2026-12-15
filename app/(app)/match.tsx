import { Image } from 'expo-image'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native'

import { art } from '@/art'
import { useLive, useMatch, usePlay, useWalletAddress } from '@/features/app/hooks'
import { Badge, Section, Shade } from '@/features/app/look'
import { cents, usd, winsIf } from '@/features/app/money'
import { useBusy } from '@/features/app/notice'
import { BetsCard, FundsCard, Note, errText, useAction } from '@/features/app/parts'
import type { Match as MatchData, MatchStage } from '@/features/app/schemas'
import { colors } from '@/theme'
import { Card, Plate, T } from '@/ui/kit'

const STAGES: [MatchStage, string][] = [
  ['creating', 'Opened'],
  ['matching', 'Pool'],
  ['live', 'Live'],
  ['result', 'Result'],
  ['settled', 'Paid out'],
]

const STAGE_TEXT: Record<MatchStage, string> = {
  creating: 'Registering the match with the oracle and opening its market on devnet. About a minute.',
  matching: 'The pool is open. Back a side now; the price it settles on opens the live market.',
  live: 'The live market is trading. Bet as the match goes, or lock in a profit.',
  result: 'The oracle has the result. Winners can claim in a moment.',
  settling: 'Settling on chain.',
  settled: 'Settled. If you backed the winner, claim your winnings below.',
  cancelled: 'This match was cancelled. Anything staked can be claimed back.',
  failed: 'This match hit a problem.',
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function Head({ d }: { d: MatchData }) {
  const at = Math.max(
    0,
    STAGES.findIndex(([s]) => s === (d.stage === 'settling' ? 'result' : d.stage)),
  )
  const left = Math.max(0, Math.round((d.stage === 'live' ? d.liveEndsAt : d.kickoff) - d.now))
  const timer =
    d.stage === 'matching' ? ['to kickoff', clock(left)] : d.stage === 'live' ? ['betting left', clock(left)] : null
  return (
    <View style={hero}>
      <Image source={art.stadium} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
      <Shade from={0.55} to={0.95} />
      <View style={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T v="label" color={d.mode === 'real' ? colors.gold : colors.cyan} style={{ fontSize: 10, flex: 1 }}>
            {d.mode === 'real' ? 'REAL MATCH · RESULT FROM THE DATA FEED' : 'PRACTICE MATCH · DEVNET'}
          </T>
          {d.stage === 'live' ? (
            <View style={liveTag}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.pink }} />
              <T v="label" color={colors.pinkLight} style={{ fontSize: 10 }}>
                LIVE
              </T>
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
          <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <Badge name={d.home} size={54} crest={d.homeCrest} />
            <T v="h2" style={{ fontSize: 16, textAlign: 'center' }} numberOfLines={2}>
              {d.home}
            </T>
          </View>
          <View style={{ width: 96, alignItems: 'center' }}>
            {timer ? (
              <>
                <T v="num" color={colors.cyan} style={{ fontSize: 24 }}>
                  {timer[1]}
                </T>
                <T v="small">{timer[0]}</T>
              </>
            ) : (
              <T v="h1" color={colors.muted}>
                v
              </T>
            )}
          </View>
          <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <Badge name={d.away} size={54} crest={d.awayCrest} />
            <T v="h2" style={{ fontSize: 16, textAlign: 'center' }} numberOfLines={2}>
              {d.away}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 18 }}>
          {STAGES.map(([s, label], i) => (
            <View key={s} style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: i <= at ? colors.cyan : 'rgba(255,255,255,0.16)',
                }}
              />
              <T v="small" color={i <= at ? colors.cyan : colors.muted} style={{ fontSize: 10, textAlign: 'center' }}>
                {label}
              </T>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

function Ticket({ market, live, closed }: { market: string; live: boolean; closed: string | null }) {
  const wallet = useWalletAddress()
  const data = useLive(market).data
  const act = useAction()
  const [side, setSide] = useState<'yes' | 'no'>('yes')
  const [amount, setAmount] = useState(10)
  const inplay = data?.extra?.inplay?.trading ? data.extra.inplay : null
  const yes = inplay?.yes_price ?? data?.yes_price
  const no = inplay?.no_price ?? data?.no_price
  const price = Number(side === 'yes' ? yes : no)
  const wins = winsIf(amount, price, !!inplay)
  const sideName = side === 'yes' ? 'Yes' : 'No'

  return (
    <View style={{ gap: 12 }}>
      <T v="label" color={colors.soft} style={{ fontSize: 11, marginTop: 18 }}>
        {(data?.title ?? 'Will the home side win?').toUpperCase()}
      </T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['yes', 'no'] as const).map((s) => {
          const on = side === s
          const tint = s === 'yes' ? colors.cyan : colors.pinkLight
          return (
            <Pressable
              key={s}
              onPress={() => setSide(s)}
              style={[
                pick,
                on && {
                  borderWidth: 2,
                  borderColor: tint,
                  backgroundColor: s === 'yes' ? colors.cyanSoft : colors.pinkSoft,
                },
              ]}
            >
              <T v="body" color={on ? tint : colors.muted}>
                {s === 'yes' ? 'Yes' : 'No'}
              </T>
              <T v="num" style={{ fontSize: 28 }}>
                {cents(s === 'yes' ? yes : no)}
              </T>
            </Pressable>
          )
        })}
      </View>
      <Card style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row' }}>
          <T v="label" style={{ flex: 1, fontSize: 11 }}>
            STAKE
          </T>
          <T v="small">{inplay ? 'Live price' : 'Pool price'}</T>
        </View>
        <T v="title" style={{ fontSize: 34, lineHeight: 38 }}>
          {usd(amount)}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[5, 10, 25, 50].map((q) => {
            const on = amount === q
            return (
              <Pressable key={q} onPress={() => setAmount(q)} style={[chipBtn, on && chipOn]}>
                <T v="h2" color={on ? colors.cyan : colors.soft} style={{ fontSize: 14 }}>
                  ${q}
                </T>
              </Pressable>
            )
          })}
        </View>
        <View style={{ height: 1, backgroundColor: colors.line, marginTop: 4 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T v="body" color={colors.soft} style={{ flex: 1 }}>
            Wins about
          </T>
          <T v="h2" color={colors.cyan}>
            {wins ? `${usd(wins)} if right` : '…'}
          </T>
        </View>
      </Card>
      {closed ? <Note>{closed}</Note> : null}
      {act.err ? <Note tone="bad">{act.err}</Note> : null}
      <Plate
        label={
          !wallet
            ? 'Connect your wallet first'
            : act.preparing
              ? 'Getting your transaction'
              : `${live ? 'Bet live' : 'Back'} ${sideName} · ${usd(amount, 0)}`
        }
        disabled={!wallet || !!closed || act.preparing}
        onPress={() =>
          act.start({
            kind: 'buy',
            market,
            side,
            amount,
            label: `${live ? 'Bet live' : 'Back'} ${usd(amount)} on ${sideName}`,
          })
        }
        style={{ minHeight: 56 }}
      />
      <T v="small" style={{ textAlign: 'center' }}>
        Nothing is signed until you approve it in your wallet.
      </T>
      {act.sheet}
    </View>
  )
}

export default function Match() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const wallet = useWalletAddress()
  const m = useMatch(id)
  const play = usePlay(id ?? '')
  useBusy(play.isPending, 'Playing the match to full time…')

  if (m.isPending)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <ActivityIndicator color={colors.cyan} />
        <T v="small">Loading the match</T>
      </View>
    )
  if (!m.data)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
        <Note tone="bad">{errText(m.error)}</Note>
        <T v="body" style={{ textAlign: 'center' }}>
          This match could not be loaded.
        </T>
        <Plate kind="ghost" label="Try again" onPress={() => m.refetch()} />
      </View>
    )
  const d = m.data
  const market = d.market ?? null
  const trading = d.stage === 'matching' || d.stage === 'live'
  const closed = !market ? 'The market is still opening.' : !trading ? 'Betting is closed for this match.' : null
  const pool = d.crowd.reduce((a, c) => a + c.usdc, 0)

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
      <Head d={d} />
      <T v="small" style={{ marginTop: 10 }}>
        {STAGE_TEXT[d.stage]}
        {d.crowd.length ? `  ${d.crowd.length} backers · ${usd(pool)} in the pool (simulated crowd, test money).` : ''}
      </T>
      {d.error ? <Note tone="bad">{d.error}</Note> : null}
      {!wallet ? (
        <View style={{ marginTop: 12 }}>
          <FundsCard />
        </View>
      ) : null}
      {market ? <Ticket market={market} live={d.stage === 'live'} closed={closed} /> : null}
      {d.canPlay ? (
        <>
          <Section title="Play the result" right={<T v="small">practice only</T>} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['home', 'draw', 'away'] as const).map((o) => (
              <Plate
                key={o}
                kind="ghost"
                label={o === 'home' ? d.home : o === 'away' ? d.away : 'Draw'}
                style={{ flex: 1, minHeight: 44, paddingHorizontal: 6 }}
                disabled={play.isPending}
                onPress={() => play.mutate(o)}
              />
            ))}
          </View>
          {play.error ? <Note tone="bad">{errText(play.error)}</Note> : null}
        </>
      ) : null}
      <Section title="Your bets on this match" />
      <BetsCard market={market} />
    </ScrollView>
  )
}

const hero = {
  borderRadius: 24,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  backgroundColor: colors.card,
}
const liveTag = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 7,
  backgroundColor: 'rgba(255,0,135,0.18)',
}
const pick = {
  flex: 1,
  height: 80,
  paddingHorizontal: 16,
  justifyContent: 'center' as const,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  backgroundColor: colors.card,
}
const chipBtn = {
  flex: 1,
  height: 40,
  borderRadius: 12,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
}
const chipOn = { borderColor: colors.cyan, backgroundColor: colors.cyanSoft }

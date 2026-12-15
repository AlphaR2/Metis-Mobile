import { Image } from 'expo-image'
import { Pressable, ScrollView, View } from 'react-native'

import { art } from '@/art'
import { Section, Shade, priceText, useHistory } from '@/features/app/look'
import { usePlayer } from '@/features/player/store'
import { colors } from '@/theme'
import { Card, Plate, T, fmt, go } from '@/ui/kit'

const SOON = [
  ['Liftoff', 'Ride a rocket as high as the price climbs.', art.liftoff],
  ['Fights', 'Back a fighter, watch the bout live.', art.fights],
  ['Races', 'Pick a runner, share the pot.', art.races],
] as const

const MINES: [string, string][] = [
  ['solana', 'SOL'],
  ['bitcoin', 'BTC'],
  ['bonk', 'BONK'],
  ['pump-fun', 'PUMP'],
]

function MinePrice({ id, sym }: { id: string; sym: string }) {
  const h = useHistory(id)
  const p = h[h.length - 1] ?? 0
  const up = h.length < 2 || p >= h[0]
  return (
    <View style={price}>
      <T v="small" color={colors.soft}>
        {sym}
      </T>
      <T v="num" color={up ? colors.cyan : colors.pinkLight} style={{ fontSize: 15 }} numberOfLines={1}>
        {priceText(p)}
      </T>
    </View>
  )
}

/** The Game tab: Dig (playable on live CoinGecko prices) and the games on the way. */
export default function Games() {
  const jobs = usePlayer((p) => p.jobs)
  const done = jobs.filter((j) => j.progress >= j.goal).length
  const day = usePlayer((p) => p.dailyDay)
  const play = usePlayer((p) => p.practice)

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 4, marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <T v="h1" style={{ fontSize: 28, lineHeight: 32 }}>
            Games
          </T>
          <T v="small">The same engine, played as games.</T>
        </View>
        <Pressable onPress={() => go('/wallet')} style={chip}>
          <Image source={art.coins} style={{ width: 18, height: 18 }} contentFit="contain" />
          <T v="num">{fmt(play, 0)}</T>
          <T v="small">play</T>
        </Pressable>
      </View>

      <Pressable onPress={() => go('/dig')} style={hero}>
        <Image
          source={art.digCover}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
          contentFit="cover"
        />
        <Shade from={0} to={0.96} />
        <View style={{ position: 'absolute', left: 14, top: 14, flexDirection: 'row', gap: 6 }}>
          <View style={tag}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.cyan }} />
            <T v="label" color={colors.text} style={{ fontSize: 10 }}>
              LIVE PRICES
            </T>
          </View>
        </View>
        <View style={{ padding: 18, gap: 6 }}>
          <T v="title" style={{ fontSize: 36, lineHeight: 40 }}>
            Dig
          </T>
          <T v="body" color={colors.soft}>
            Ride a live price, plant on the rock it will cross, crack it to win. Practice free or play with test eUSDC.
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {MINES.map(([id, sym]) => (
              <MinePrice key={id} id={id} sym={sym} />
            ))}
          </View>
          <Plate label="Play Dig" onPress={() => go('/dig')} style={{ marginTop: 8 }} />
          <T v="small" style={{ textAlign: 'center' }}>
            Data by CoinGecko
          </T>
        </View>
      </Pressable>

      <Section title="Coming soon" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {SOON.map(([name, line, img], i) => {
          // Two per row; the odd one out takes the full width as a banner.
          const wide = i === SOON.length - 1 && SOON.length % 2 === 1
          return (
            <View key={name} style={[soon, { width: wide ? '100%' : half }]}>
              <Image source={img} style={{ width: '100%', aspectRatio: wide ? 2.2 : 1.15 }} contentFit="cover" />
              <View style={{ padding: 12, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T v="h2" style={{ flex: 1 }}>
                    {name}
                  </T>
                  <T v="label" color={colors.gold} style={{ fontSize: 9 }}>
                    SOON
                  </T>
                </View>
                <T v="small" numberOfLines={2}>
                  {line}
                </T>
              </View>
            </View>
          )
        })}
      </View>

      <Section title="Every day" />
      <View style={{ gap: 10 }}>
        <Pressable onPress={() => go('/daily')}>
          <Card style={row}>
            <Image source={art.chest} style={{ width: 36, height: 36 }} contentFit="contain" />
            <View style={{ flex: 1 }}>
              <T v="h2">Daily chest</T>
              <T v="small">Day {(day % 7) + 1} of 7</T>
            </View>
            <T v="h2" color={colors.cyan}>
              Claim
            </T>
          </Card>
        </Pressable>
        <Pressable onPress={() => go('/jobs')}>
          <Card style={row}>
            <Image source={art.emerald} style={{ width: 36, height: 36 }} contentFit="contain" />
            <View style={{ flex: 1 }}>
              <T v="h2">Today&apos;s jobs</T>
              <T v="small">
                {done} of {jobs.length} done
              </T>
            </View>
            <T v="h2" color={colors.cyan}>
              Open
            </T>
          </Card>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const chip = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
  height: 40,
  paddingHorizontal: 12,
  borderRadius: 20,
  backgroundColor: '#150F2B',
  borderWidth: 1,
  borderColor: colors.lineStrong,
}
const hero = {
  height: 420,
  borderRadius: 26,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  justifyContent: 'flex-end' as const,
  backgroundColor: colors.card,
}
const tag = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
  paddingHorizontal: 9,
  paddingVertical: 5,
  borderRadius: 8,
  backgroundColor: 'rgba(10,7,20,0.75)',
}
const half = '48%' as const
const price = {
  width: '48%' as const,
  paddingVertical: 8,
  paddingHorizontal: 10,
  borderRadius: 12,
  backgroundColor: 'rgba(10,7,20,0.72)',
  borderWidth: 1,
  borderColor: colors.line,
}
const soon = {
  borderRadius: 18,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.line,
  backgroundColor: colors.card,
}
const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, padding: 14 }

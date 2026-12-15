import { Image } from 'expo-image'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { art } from '@/art'
import { MINES } from '@/data/dig-engine'
import { Shade } from '@/features/app/look'
import { PlayModal } from '@/features/dig/play-modal'
import { useDigUi } from '@/features/dig/ui-store'
import { usePlayer } from '@/features/player/store'
import { sfx } from '@/features/sound/sound'
import { colors } from '@/theme'
import { Bar, Card, Cave, Page, Plate, T, go, goReplace } from '@/ui/kit'

export default function DigWorld() {
  const p = usePlayer()
  const mineId = useDigUi((s) => s.mineId)
  const mine = MINES.find((m) => m.id === mineId)!
  const done = p.jobs.filter((j) => j.progress >= j.goal).length
  const [playOpen, setPlayOpen] = useState(false)
  // Screens that send the player here to start a game (how-to, mines, "dig again") ask for the modal.
  useFocusEffect(
    useCallback(() => {
      if (!useDigUi.getState().wantPlay) return
      useDigUi.getState().setWantPlay(false)
      setPlayOpen(true)
    }, []),
  )
  const play = () => {
    useDigUi.getState().setLive(null)
    sfx('tap')
    if (!p.seenTour) go('/dig/how')
    else setPlayOpen(true)
  }
  return (
    <Cave>
      <Page>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 48, marginBottom: 4 }}>
          <Pressable accessibilityLabel="Back" onPress={() => goReplace('/games')} style={back}>
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                d="M15 5l-7 7 7 7"
                stroke={colors.text}
                strokeWidth={2.4}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
          <T v="h1" style={{ letterSpacing: 3 }} color={colors.cyan}>
            DIG
          </T>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
          <View style={hero}>
            <Image
              source={art.digCover}
              style={{ position: 'absolute', width: '100%', height: '100%' }}
              contentFit="cover"
            />
            <Shade from={0} to={0.95} />
            <View style={{ padding: 18, gap: 8 }}>
              <T v="body" color={colors.soft}>
                Ride a live price down the rail. Plant dynamite where you think it goes. Crack the rock, keep the
                treasure. Up to 10x a pick.
              </T>
              <Pressable onPress={() => go('/dig/mines')} style={mineRow}>
                <View style={{ flex: 1 }}>
                  <T v="small">Mine</T>
                  <T v="h2">
                    {mine.name} · {mine.symbol}
                  </T>
                </View>
                <T v="h2" color={colors.cyan}>
                  Change
                </T>
              </Pressable>
              <Plate label="Play" onPress={play} />
            </View>
          </View>
          <Pressable onPress={() => go('/daily')}>
            <Card style={row}>
              <Image source={art.chest} style={{ width: 36, height: 36 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <T v="label" color={colors.pinkLight}>
                  DAILY CHEST
                </T>
                <T v="h2">3 bonus charges</T>
              </View>
              <T v="h2" color={colors.cyan}>
                Open
              </T>
            </Card>
          </Pressable>
          <Pressable onPress={() => go('/jobs')}>
            <Card style={{ gap: 8, padding: 14 }}>
              <T v="h2">
                Today&apos;s jobs · {done} of {p.jobs.length}
              </T>
              {p.jobs.slice(0, 3).map((j) => (
                <View key={j.id} style={{ gap: 4 }}>
                  <T v="small" color={colors.text}>
                    {j.title}
                  </T>
                  <Bar value={j.progress / j.goal} />
                </View>
              ))}
            </Card>
          </Pressable>
          <Pressable onPress={() => go('/dig/how')}>
            <Card style={row}>
              <Image source={art.dynamite} style={{ width: 36, height: 36 }} contentFit="contain" />
              <T v="h2" style={{ flex: 1 }}>
                How Dig works
              </T>
              <T v="h2" color={colors.cyan}>
                Open
              </T>
            </Card>
          </Pressable>
        </ScrollView>
      </Page>
      <PlayModal visible={playOpen} onClose={() => setPlayOpen(false)} />
    </Cave>
  )
}

const back = {
  width: 40,
  height: 40,
  borderRadius: 13,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  backgroundColor: '#150F2B',
  borderWidth: 1,
  borderColor: colors.lineStrong,
}
const hero = {
  height: 400,
  borderRadius: 24,
  overflow: 'hidden' as const,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  justifyContent: 'flex-end' as const,
  backgroundColor: colors.card,
}
const mineRow = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  padding: 12,
  borderRadius: 14,
  backgroundColor: 'rgba(10,7,20,0.75)',
  borderWidth: 1,
  borderColor: colors.lineStrong,
}
const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, padding: 14 }

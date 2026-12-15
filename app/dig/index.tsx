import { Image } from 'expo-image'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { MINES } from '@/data/dig-engine'
import { PlayModal } from '@/features/dig/play-modal'
import { useDigUi } from '@/features/dig/ui-store'
import { sfx } from '@/features/sound/sound'
import { usePlayer } from '@/features/player/store'
import { Bar, Card, Cave, Hud, Page, Plate, T, go, goReplace } from '@/ui/kit'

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
  return (
    <Cave image dim={0.5}>
      <Page>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Hud
            onPress={() => goReplace('/games')}
            style={{ width: 32, paddingHorizontal: 0, justifyContent: 'center' }}
          >
            <T v="h2">‹</T>
          </Hud>
          <T v="title" style={{ fontSize: 30, letterSpacing: 4 }} color={colors.cyan}>
            DIG
          </T>
        </View>
        <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
            <T v="body" color="#C8C6E6" style={{ maxWidth: 300 }}>
              Ride a live price down the rail. Plant dynamite where you think it goes. Crack the rock, keep the
              treasure.
            </T>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Hud>
                <T v="small" color={colors.text}>
                  {mine.name}
                </T>
              </Hud>
              <Hud>
                <T v="small" color={colors.text}>
                  1,284 underground
                </T>
              </Hud>
            </View>
            <Plate
              label="PLAY"
              onPress={() => {
                useDigUi.getState().setLive(null)
                sfx('tap')
                if (!p.seenTour) go('/dig/how')
                else setPlayOpen(true)
              }}
              style={{ width: 240 }}
            />
          </View>
          <View style={{ width: 280, gap: 8, justifyContent: 'center' }}>
            <Card>
              <T v="label" color={colors.pinkLight}>
                DAILY CHEST
              </T>
              <T v="h2" onPress={() => go('/daily')}>
                3 bonus charges ›
              </T>
            </Card>
            <Card style={{ gap: 4 }}>
              <T v="h2" onPress={() => go('/jobs')}>
                Today&apos;s jobs · {done}/{p.jobs.length} ›
              </T>
              {p.jobs.slice(0, 2).map((j) => (
                <View key={j.id} style={{ gap: 2 }}>
                  <T v="small" color={colors.text}>
                    {j.title}
                  </T>
                  <Bar value={j.progress / j.goal} />
                </View>
              ))}
            </Card>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image source={art.dynamite} style={{ width: 30, height: 30 }} contentFit="contain" />
              <T v="h2" style={{ flex: 1, fontSize: 14 }} onPress={() => go('/dig/how')}>
                How Dig works ›
              </T>
            </Card>
          </View>
        </View>
      </Page>
      <PlayModal visible={playOpen} onClose={() => setPlayOpen(false)} />
    </Cave>
  )
}

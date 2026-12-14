import { Image } from 'expo-image'
import { View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { MINES } from '@/data/dig-engine'
import { RiderCart } from '@/features/dig/rider-cart'
import { useDigUi } from '@/features/dig/ui-store'
import { usePlayer } from '@/features/player/store'
import { Bar, Card, Cave, Hud, Page, Plate, T, go, goReplace } from '@/ui/kit'

export default function DigWorld() {
  const p = usePlayer()
  const mineId = useDigUi((s) => s.mineId)
  const mine = MINES.find((m) => m.id === mineId)!
  const done = p.jobs.filter((j) => j.progress >= j.goal).length
  return (
    <Cave dim={0.5}>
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
          <View style={{ flex: 1.5, justifyContent: 'center', gap: 8 }}>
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
            <Plate label="PLAY" onPress={() => go(p.seenTour ? '/dig/play' : '/dig/how')} style={{ width: 240 }} />
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['practice', 'real'] as const).map((m) => (
                <Plate
                  key={m}
                  label={m === 'practice' ? 'Practice' : 'Real money'}
                  kind={p.mode === m ? 'pink' : 'ghost'}
                  onPress={() => p.setMode(m)}
                  style={{ minHeight: 32, paddingHorizontal: 12 }}
                />
              ))}
            </View>
            <T v="small" color={colors.pinkLight} onPress={() => go('/dig/mines')}>
              Choose another mine
            </T>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <RiderCart id={p.equipped.character} width={190} />
          </View>
          <View style={{ width: 230, gap: 8 }}>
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
    </Cave>
  )
}

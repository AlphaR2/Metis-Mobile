import { Image } from 'expo-image'
import { Pressable, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { RiderCart } from '@/features/dig/rider-cart'
import { Card, Plate, T, go } from '@/ui/kit'

const SOON = [
  ['Liftoff', 'Fly a rocket as high as the price climbs.', '🚀'],
  ['Fights', 'Back a fighter and watch the bout live.', '🥊'],
  ['Races', 'Pick a runner and share the pot.', '🏁'],
] as const

export default function Games() {
  const char = usePlayer((p) => p.equipped.character)
  const jobs = usePlayer((p) => p.jobs)
  const done = jobs.filter((j) => j.progress >= j.goal).length
  const day = usePlayer((p) => p.dailyDay)
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={() => go('/dig')}
          style={{ flex: 1, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: colors.pink }}
        >
          <Image
            source={art.tunnel}
            style={{ position: 'absolute', width: '100%', height: '70%' }}
            contentFit="cover"
          />
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              backgroundColor: 'rgba(10,7,20,0.55)',
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: 10,
              top: 10,
              backgroundColor: colors.cyan,
              borderRadius: 6,
              paddingHorizontal: 6,
              paddingVertical: 2,
            }}
          >
            <T v="label" color="#06222A" style={{ fontSize: 9 }}>
              LIVE
            </T>
          </View>
          <View style={{ position: 'absolute', right: 10, top: 10 }}>
            <T v="small" style={{ fontSize: 10 }}>
              1,284 playing
            </T>
          </View>
          <View style={{ position: 'absolute', right: 2, top: 66 }}>
            <RiderCart id={char} width={110} />
          </View>
          <View style={{ position: 'absolute', left: 12, bottom: 12, right: 12, gap: 4 }}>
            <T v="h1" style={{ fontSize: 26 }}>
              Dig
            </T>
            <T v="small" color="#C8C6E6">
              Ride a live price, crack the rock.
            </T>
            <Plate label="PLAY" onPress={() => go('/dig')} style={{ marginTop: 4 }} />
          </View>
        </Pressable>
        {SOON.map(([name, tag, icon]) => (
          <View
            key={name}
            style={{
              flex: 1,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: '#130E24',
              alignItems: 'center',
              paddingTop: 16,
              paddingHorizontal: 10,
              gap: 6,
            }}
          >
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T v="title" style={{ fontSize: 32 }}>
                {icon}
              </T>
            </View>
            <T v="h2" color="#C8C6E6">
              {name}
            </T>
            <T v="small" style={{ textAlign: 'center', fontSize: 10 }}>
              {tag}
            </T>
            <T v="label" color={colors.gold} style={{ fontSize: 10 }}>
              COMING SOON
            </T>
            <Pressable
              style={{
                marginTop: 'auto',
                marginBottom: 10,
                alignSelf: 'stretch',
                height: 34,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.lineStrong,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T v="small" color={colors.text}>
                Notify me
              </T>
            </Pressable>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => go('/daily')} style={{ flex: 1 }}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
            <Image source={art.chest} style={{ width: 30, height: 30 }} contentFit="contain" />
            <T v="body" style={{ flex: 1, fontFamily: undefined }}>
              Daily chest · day {(day % 7) + 1} of 7
            </T>
            <T v="num" color={colors.cyan} style={{ fontSize: 11 }}>
              CLAIM
            </T>
          </Card>
        </Pressable>
        <Pressable onPress={() => go('/jobs')} style={{ flex: 1 }}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
            <Image source={art.emerald} style={{ width: 30, height: 30 }} contentFit="contain" />
            <T v="body" style={{ flex: 1 }}>
              Today&apos;s jobs · {done} of {jobs.length} done
            </T>
            <T v="num" color={colors.cyan} style={{ fontSize: 11 }}>
              OPEN
            </T>
          </Card>
        </Pressable>
      </View>
    </View>
  )
}

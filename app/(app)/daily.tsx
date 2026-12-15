import { Image } from 'expo-image'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Card, Gold, Plate, T } from '@/ui/kit'

const rewardOf = (d: number) => (d === 7 ? 200 : 25 * d)

export default function Daily() {
  const p = usePlayer()
  const today = new Date().toISOString().slice(0, 10)
  const claimed = p.dailyClaimedOn === today
  const [got, setGot] = useState(false)
  const day = claimed ? p.dailyDay : (p.dailyDay % 7) + 1
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
        <Image source={art.chest} style={{ width: 120, height: 120 }} contentFit="contain" />
        <T v="label" color={colors.pinkLight}>
          DAILY CHEST · DAY {day} OF 7
        </T>
        <T v="h1" style={{ textAlign: 'center' }}>
          {claimed ? 'Come back tomorrow' : `${rewardOf(day)} Gold and 3 free charges`}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Gold />
          <T v="small">Gold is for looks only.</T>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => {
          const done = d <= p.dailyDay
          const next = !claimed && d === day
          return (
            <View
              key={d}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 10,
                gap: 2,
                borderRadius: 12,
                borderWidth: next ? 2 : 1,
                borderColor: next ? colors.primary : done ? colors.cyan : colors.line,
                backgroundColor: done ? colors.cyanSoft : colors.card,
              }}
            >
              <T v="label" color={done || next ? colors.text : colors.muted} style={{ fontSize: 9 }}>
                DAY {d}
              </T>
              <T v="num" color={done ? colors.cyan : colors.text} style={{ fontSize: 12 }}>
                {rewardOf(d)}
              </T>
            </View>
          )
        })}
      </View>

      <Plate
        label={claimed ? (got ? 'Claimed!' : 'Already claimed') : 'Claim chest'}
        disabled={claimed}
        onPress={() => setGot(p.claimDaily(today))}
      />
    </ScrollView>
  )
}

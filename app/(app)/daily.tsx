import { useState } from 'react'
import { View } from 'react-native'

import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Card, Gold, Plate, T } from '@/ui/kit'

export default function Daily() {
  const p = usePlayer()
  const today = new Date().toISOString().slice(0, 10)
  const claimed = p.dailyClaimedOn === today
  const [got, setGot] = useState(false)
  const day = claimed ? p.dailyDay : (p.dailyDay % 7) + 1
  return (
    <Card style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <T v="label" color={colors.pinkLight}>
        DAILY CHEST · DAY {day} OF 7
      </T>
      <T v="h1">{claimed ? 'Come back tomorrow' : `${day === 7 ? 200 : 25 * day} Gold and 3 free charges`}</T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <View
            key={d}
            style={{
              width: 52,
              height: 8,
              borderRadius: 4,
              backgroundColor: d <= (claimed ? p.dailyDay : p.dailyDay) ? colors.cyan : 'rgba(255,255,255,0.12)',
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Gold />
        <T v="small">Gold is for looks only.</T>
      </View>
      <Plate
        label={claimed ? (got ? 'Claimed!' : 'Already claimed') : 'Claim chest'}
        disabled={claimed}
        onPress={() => setGot(p.claimDaily(today))}
        style={{ width: 240 }}
      />
    </Card>
  )
}

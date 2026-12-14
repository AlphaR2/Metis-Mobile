import { View } from 'react-native'

import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Bar, Card, Gold, Plate, T } from '@/ui/kit'

export default function Jobs() {
  const jobs = usePlayer((p) => p.jobs)
  const claim = usePlayer((p) => p.claimJob)
  return (
    <Card style={{ flex: 1, gap: 8 }}>
      <T v="h2">Today&apos;s jobs</T>
      {jobs.map((j) => {
        const ready = j.progress >= j.goal && !j.claimed
        return (
          <View key={j.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row' }}>
                <T v="body" style={{ flex: 1 }}>
                  {j.title}
                </T>
                <T v="num" style={{ fontSize: 12 }}>
                  {j.progress}/{j.goal}
                </T>
              </View>
              <Bar value={j.progress / j.goal} />
            </View>
            <View style={{ width: 110, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Gold size={14} />
              <T v="small">{j.gold} Gold + 100 XP</T>
            </View>
            <Plate
              label={j.claimed ? 'Done' : 'Claim'}
              kind={ready ? 'pink' : 'ghost'}
              disabled={!ready}
              onPress={() => claim(j.id)}
              style={{ width: 90, minHeight: 34 }}
            />
          </View>
        )
      })}
      <T v="small" color={colors.muted}>
        Jobs reset every day.
      </T>
    </Card>
  )
}

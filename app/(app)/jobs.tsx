import { ScrollView, View } from 'react-native'

import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Bar, Card, Gold, Plate, T } from '@/ui/kit'

export default function Jobs() {
  const jobs = usePlayer((p) => p.jobs)
  const claim = usePlayer((p) => p.claimJob)
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ marginTop: 4 }}>
        <T v="h1">Today&apos;s jobs</T>
        <T v="small">Jobs reset every day.</T>
      </View>
      {jobs.map((j) => {
        const ready = j.progress >= j.goal && !j.claimed
        return (
          <Card key={j.id} style={{ gap: 10, borderColor: ready ? colors.cyan : colors.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T v="h2" style={{ flex: 1 }}>
                {j.title}
              </T>
              <T v="num" style={{ fontSize: 14 }}>
                {Math.min(j.progress, j.goal)}/{j.goal}
              </T>
            </View>
            <Bar value={j.progress / j.goal} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Gold size={16} />
                <T v="body" color={colors.soft}>
                  {j.gold} Gold + 100 XP
                </T>
              </View>
              <Plate
                label={j.claimed ? 'Done' : 'Claim'}
                kind={ready ? 'pink' : 'ghost'}
                disabled={!ready}
                onPress={() => claim(j.id)}
                style={{ minWidth: 110, minHeight: 40 }}
              />
            </View>
          </Card>
        )
      })}
    </ScrollView>
  )
}

import { ScrollView, View } from 'react-native'

import { colors } from '@/theme'
import { Card, Gold, T } from '@/ui/kit'

export default function Currencies() {
  const col = (icon: React.ReactNode, name: string, color: string, what: string, how: string, rule: string) => (
    <Card style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {icon}
        <T v="h1" color={color} style={{ fontSize: 20 }}>
          {name}
        </T>
      </View>
      <T v="body">{what}</T>
      <T v="label" style={{ marginTop: 4 }}>
        HOW YOU GET IT
      </T>
      <T v="small" color="#C8C6E6">
        {how}
      </T>
      <T v="small" style={{ marginTop: 'auto' }}>
        {rule}
      </T>
    </Card>
  )
  const badge = (txt: string, bg: string) => (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T v="num" color="#fff">
        {txt}
      </T>
    </View>
  )
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <T v="h1" style={{ fontSize: 20 }}>
        Three things you earn
      </T>
      <View style={{ gap: 10 }}>
        {col(
          badge('$', '#2775CA'),
          'USDC',
          '#7DB8FF',
          'Real money. This is what you stake and what you can withdraw.',
          'Deposit it, or win it from finds in Real money mode.',
          'Practice mode uses play money that cannot be withdrawn.',
        )}
        {col(
          <Gold size={36} />,
          'Gold',
          colors.gold,
          'Soft coins for looks: characters, carts, lanterns and trails.',
          'Every find drops Gold (a coin 5, relic chest 120), plus jobs and level ups.',
          "Gold can't be bought, sold or withdrawn, and never changes odds.",
        )}
        {col(
          badge('XP', colors.pink),
          'XP',
          colors.cyan,
          'Your progress. It fills the bar and raises your level.',
          'Planting charges, finds and daily jobs. Staking more does not earn more.',
          'Levels unlock mines, rewards and titles up to Level 50.',
        )}
      </View>
    </ScrollView>
  )
}

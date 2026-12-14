import { View } from 'react-native'

import { colors } from '@/theme'
import { MOCK_LEADERBOARD, usePlayer } from '@/features/player/store'
import { Card, Face, T, fmt } from '@/ui/kit'

export default function Leaderboard() {
  const me = usePlayer()
  const rows = [
    ...MOCK_LEADERBOARD,
    { name: `You · ${me.displayName}`, handle: `@${me.username}`, character: me.equipped.character, pnl: me.pnl },
  ].sort((a, b) => b.pnl - a.pnl)
  return (
    <Card style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row' }}>
        <T v="h2" style={{ flex: 1 }}>
          This week
        </T>
        <T v="small">Real-money P&L</T>
      </View>
      {rows.map((r, i) => {
        const mine = r.handle === `@${me.username}`
        return (
          <View
            key={r.handle}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              height: 36,
              marginTop: 4,
              paddingHorizontal: 10,
              borderRadius: 12,
              backgroundColor: mine ? colors.pinkSoft : 'transparent',
              borderWidth: mine ? 1 : 0,
              borderColor: colors.pink,
            }}
          >
            <T v="num" color={i < 3 ? colors.gold : colors.muted} style={{ width: 22, textAlign: 'center' }}>
              {i + 1}
            </T>
            <Face id={r.character} size={28} />
            <T v="body" style={{ flex: 1 }}>
              {r.name} <T v="small">{r.handle}</T>
            </T>
            <T v="num" color={r.pnl >= 0 ? colors.cyan : colors.loss}>
              {r.pnl >= 0 ? '+' : '-'}${fmt(Math.abs(r.pnl))}
            </T>
          </View>
        )
      })}
    </Card>
  )
}

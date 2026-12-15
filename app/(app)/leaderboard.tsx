import { useQuery } from '@tanstack/react-query'
import { ActivityIndicator, View } from 'react-native'

import { characters, type CharacterId } from '@/art'
import { fetchLeaderboard } from '@/data/dig-live'
import { useWalletAddress } from '@/features/app/hooks'
import { usePlayer } from '@/features/player/store'
import { colors } from '@/theme'
import { Card, Face, T, fmt } from '@/ui/kit'

const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`
const isFace = (f: string): f is CharacterId => f in characters

/** This week's Dig results, from the rounds the server has settled. Nothing here is made up. */
export default function Leaderboard() {
  const me = usePlayer()
  const wallet = useWalletAddress()
  const q = useQuery({ queryKey: ['leaderboard'], queryFn: fetchLeaderboard, refetchInterval: 30_000 })
  const rows = q.data ?? []
  return (
    <Card style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row' }}>
        <T v="h2" style={{ flex: 1 }}>
          This week
        </T>
        <T v="small">Dig P&L · test eUSDC</T>
      </View>
      {q.isPending ? (
        <View style={{ paddingVertical: 32, alignItems: 'center' }}>
          <ActivityIndicator color={colors.cyan} />
        </View>
      ) : null}
      {!q.isPending && !rows.length ? (
        <T v="small" style={{ marginTop: 16 }}>
          {q.isError
            ? 'The leaderboard is not reachable right now.'
            : 'No finished Dig rounds this week yet. Play a round and you are on the board.'}
        </T>
      ) : null}
      {rows.map((r, i) => {
        const mine = !!wallet && r.wallet === wallet
        const name = mine ? `You · ${me.displayName || r.name || short(r.wallet)}` : r.name || short(r.wallet)
        const handle = r.handle ? `@${r.handle}` : r.name ? short(r.wallet) : ''
        const face: CharacterId = mine ? me.equipped.character : isFace(r.face) ? r.face : 'mole'
        return (
          <View
            key={r.wallet}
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
            <Face id={face} size={28} />
            <T v="body" style={{ flex: 1 }} numberOfLines={1}>
              {name} <T v="small">{handle}</T>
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

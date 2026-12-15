import { View } from 'react-native'

import { colors } from '@/theme'
import { useDigUi } from '@/features/dig/ui-store'
import { Card, Cave, Page, Plate, T, fmt, go, goReplace } from '@/ui/kit'
import { openPlay } from '@/features/dig/open-play'

export default function Summary() {
  const s = useDigUi((x) => x.summary)
  if (!s)
    return (
      <Cave>
        <Page>
          <Plate label="Back to Dig" onPress={() => goReplace('/dig')} />
        </Page>
      </Cave>
    )
  const stat = (l: string, v: string, c?: string) => (
    <Card style={{ width: '31%', flexGrow: 1 }}>
      <T v="label">{l}</T>
      <T v="h1" color={c} style={{ fontSize: 22 }}>
        {v}
      </T>
    </Card>
  )
  const mins = Math.max(1, Math.round(s.seconds / 60))
  // A real session's result is what the vault actually paid, not the sum shown on the board.
  const net = s.real && s.payout != null && s.deposit != null ? s.payout - s.deposit : s.net
  return (
    <Cave>
      <Page>
        <View style={{ flex: 1, justifyContent: 'center', gap: 10 }}>
          <T v="label" color={colors.pinkLight}>
            SHIFT REPORT · {s.mine.toUpperCase()} · {s.real ? 'REAL' : 'PRACTICE'}
          </T>
          <T v="title" color={net >= 0 ? colors.cyan : colors.loss}>
            {net >= 0 ? '+' : '-'}${fmt(Math.abs(net))}
          </T>
          {s.real ? (
            <T v="small" color={colors.muted}>
              {s.payout != null
                ? `Deposited $${fmt(s.deposit ?? 0)} · the vault paid back $${fmt(s.payout)} to your wallet${s.settleSig ? ` · tx ${s.settleSig.slice(0, 8)}…` : ''}`
                : 'Settling with the vault…'}
            </T>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {stat('CHARGES', String(s.planted))}
            {stat('FINDS', String(s.finds))}
            {stat('BEST FIND', s.best ?? 'none')}
            {stat('XP', `+${s.xp}`, colors.cyan)}
            {stat('GOLD', `+${s.gold}`, colors.gold)}
            {stat('TIME', `${mins} min`)}
          </View>
          <View style={{ gap: 10, marginTop: 8 }}>
            <Plate label="Dig again" onPress={openPlay} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Plate label="Back to games" kind="ghost" onPress={() => goReplace('/games')} style={{ flex: 1 }} />
              <Plate label="Progress" kind="ghost" onPress={() => go('/progress')} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Page>
    </Cave>
  )
}

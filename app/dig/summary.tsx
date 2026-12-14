import { View } from 'react-native'

import { colors } from '@/theme'
import { useDigUi } from '@/features/dig/ui-store'
import { Card, Cave, Page, Plate, T, fmt, go, goReplace } from '@/ui/kit'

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
    <Card style={{ flex: 1 }}>
      <T v="label">{l}</T>
      <T v="h1" color={c} style={{ fontSize: 22 }}>
        {v}
      </T>
    </Card>
  )
  const mins = Math.max(1, Math.round(s.seconds / 60))
  return (
    <Cave dim={0.82}>
      <Page>
        <View style={{ flex: 1, justifyContent: 'center', gap: 10 }}>
          <T v="label" color={colors.pinkLight}>
            SHIFT REPORT · {s.mine.toUpperCase()} · {s.real ? 'REAL' : 'PRACTICE'}
          </T>
          <T v="title" color={s.net >= 0 ? colors.cyan : colors.loss}>
            {s.net >= 0 ? '+' : '-'}${fmt(Math.abs(s.net))}
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {stat('CHARGES', String(s.planted))}
            {stat('FINDS', String(s.finds))}
            {stat('BEST FIND', s.best ?? 'none')}
            {stat('XP', `+${s.xp}`, colors.cyan)}
            {stat('GOLD', `+${s.gold}`, colors.gold)}
            {stat('TIME', `${mins} min`)}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, maxWidth: 520 }}>
            <Plate label="Dig again" onPress={() => goReplace('/dig/play')} style={{ flex: 1 }} />
            <Plate label="Back to games" kind="ghost" onPress={() => goReplace('/games')} style={{ flex: 1 }} />
            <Plate label="Progress" kind="ghost" onPress={() => go('/progress')} style={{ flex: 1 }} />
          </View>
        </View>
      </Page>
    </Cave>
  )
}

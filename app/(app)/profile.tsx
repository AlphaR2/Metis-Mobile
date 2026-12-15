import { ScrollView, View } from 'react-native'

import { colors } from '@/theme'
import { titleFor, xpToNext } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { Bar, Card, Face, Gold, Plate, T, fmt, go } from '@/ui/kit'

export default function Profile() {
  const p = usePlayer()
  const need = xpToNext(p.level)
  const stat = (label: string, v: string, color?: string) => (
    <Card style={{ flexBasis: '40%', flexGrow: 1, paddingVertical: 10 }}>
      <T v="label">{label}</T>
      <T v="h1" color={color} style={{ fontSize: 20 }}>
        {v}
      </T>
    </Card>
  )
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Face id={p.equipped.character} size={64} />
          <View style={{ flex: 1 }}>
            <T v="h2">{p.displayName}</T>
            <T v="small">@{p.username}</T>
            <T v="label" color={colors.gold} style={{ marginTop: 3 }}>
              {titleFor(p.level).toUpperCase()}
            </T>
          </View>
        </View>
        <T v="label">
          LEVEL {p.level} · {p.xp.toLocaleString()} / {need.toLocaleString()} XP
        </T>
        <Bar value={p.xp / need} height={8} />
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Gold />
          <T v="num">{p.gold.toLocaleString()}</T>
          <T v="small">Gold</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Plate label="Level" kind="ghost" onPress={() => go('/progress')} style={{ flex: 1, minHeight: 38 }} />
          <Plate label="Share" onPress={() => go('/share')} style={{ flex: 1, minHeight: 38 }} />
        </View>
      </Card>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {stat('DIGS', p.digs.toLocaleString())}
          {stat('FINDS', p.finds.toLocaleString())}
          {stat('BEST STREAK', String(p.bestStreak))}
          {stat('VOLUME', `$${fmt(p.volume)}`)}
          {stat(
            'REAL P&L',
            `${p.pnl >= 0 ? '+' : '-'}$${fmt(Math.abs(p.pnl))}`,
            p.pnl >= 0 ? colors.cyan : colors.loss,
          )}
          {stat('LOGIN STREAK', `${p.loginStreak} d`)}
        </View>
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row' }}>
            <T v="label" style={{ flex: 1 }}>
              RECENT FINDS
            </T>
            <T v="small" color={colors.cyan} onPress={() => go('/vault')}>
              Open vault
            </T>
          </View>
          {p.vault.length === 0 ? (
            <T v="small">No finds yet. Plant a charge in Dig.</T>
          ) : (
            p.vault.slice(0, 3).map((f) => (
              <T key={f.id} v="body">
                {f.tier.toUpperCase()} · {f.multiplier.toFixed(1)}x · +${fmt(f.payout)} on {f.symbol}
                {f.real ? '' : ' (practice)'}
              </T>
            ))
          )}
        </Card>
      </View>
    </ScrollView>
  )
}

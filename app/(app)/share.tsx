import { Share, View } from 'react-native'

import { colors } from '@/theme'
import { titleFor } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { Body, Plate, T, fmt } from '@/ui/kit'

export default function ShareCard() {
  const p = usePlayer()
  const best = p.vault[0]
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 380,
          height: 220,
          borderRadius: 20,
          borderWidth: 2,
          borderColor: colors.pink,
          backgroundColor: '#130E24',
          padding: 16,
          flexDirection: 'row',
        }}
      >
        <View style={{ flex: 1 }}>
          <T v="label" color={colors.pinkLight}>
            METIS · DIG
          </T>
          <T v="h1">{p.displayName}</T>
          <T v="small">
            @{p.username} · Level {p.level} {titleFor(p.level)}
          </T>
          <T v="title" color={colors.cyan} style={{ fontSize: 34, marginTop: 12 }}>
            {best ? `${best.multiplier.toFixed(1)}x` : '—'}
          </T>
          <T v="small">{best ? `best recent find${best.real ? '' : ' (practice)'}` : 'no finds yet'}</T>
          <T v="small" style={{ marginTop: 'auto' }}>
            {p.finds} finds · best streak {p.bestStreak} · P&L ${fmt(p.pnl)}
          </T>
        </View>
        <Body id={p.equipped.character} height={190} />
      </View>
      <Plate
        label="Share"
        onPress={() =>
          Share.share({ message: `I'm Level ${p.level} on Metis, ${p.finds} finds so far. metismarkets.xyz` })
        }
        style={{ width: 140 }}
      />
    </View>
  )
}

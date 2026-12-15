import { Image } from 'expo-image'
import { ScrollView, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { TIERS } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { Card, T, fmt } from '@/ui/kit'

const IMG = { coin: art.coins, emerald: art.emerald, diamond: art.diamond, relic: art.chest }

export default function Vault() {
  const vault = usePlayer((p) => p.vault)
  const count = (t: keyof typeof IMG) => vault.filter((f) => f.tier === t).length
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(IMG) as (keyof typeof IMG)[]).map((t) => (
            <Card key={t} style={{ flexBasis: '40%', flexGrow: 1, alignItems: 'center', paddingVertical: 12 }}>
              <Image source={IMG[t]} style={{ width: 40, height: 40 }} contentFit="contain" />
              <T v="num">{count(t)}</T>
              <T v="label">{TIERS[t].label.toUpperCase()}</T>
            </Card>
          ))}
        </View>
        <T v="small">Every find is kept with a link to its transaction on Solana.</T>
      </View>
      <Card>
        <T v="label" style={{ marginBottom: 6 }}>
          ALL FINDS
        </T>
        <View>
          {vault.length === 0 ? (
            <T v="small">Nothing here yet.</T>
          ) : (
            vault.map((f) => (
              <View
                key={f.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  height: 36,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.line,
                }}
              >
                <Image source={IMG[f.tier]} style={{ width: 26, height: 26 }} contentFit="contain" />
                <T v="body" style={{ flex: 1 }}>
                  {TIERS[f.tier].label} · {f.multiplier.toFixed(1)}x on {f.symbol}
                  {f.real ? '' : ' · practice'}
                </T>
                <T v="num" color={colors.cyan}>
                  +${fmt(f.payout)}
                </T>
              </View>
            ))
          )}
        </View>
      </Card>
    </ScrollView>
  )
}

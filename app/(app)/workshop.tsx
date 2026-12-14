import { View } from 'react-native'

import { colors } from '@/theme'
import { SHOP, usePlayer } from '@/features/player/store'
import { Body, Card, Gold, Hud, Plate, T } from '@/ui/kit'
import type { CharacterId } from '@/art'

export default function Workshop() {
  const p = usePlayer()
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T v="h1" style={{ fontSize: 20 }}>
          Workshop
        </T>
        <T v="small" style={{ flex: 1 }}>
          Looks only. Nothing here changes your odds or payouts.
        </T>
        <Hud>
          <Gold />
          <T v="num">{p.gold.toLocaleString()} Gold</T>
        </Hud>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SHOP.map((it) => {
          const own = p.owned.includes(it.id)
          const equipped =
            Object.values(p.equipped).includes(it.id) ||
            (it.kind === 'character' && p.equipped.character === (it.id.slice(5) as CharacterId))
          const locked = p.level < it.level
          const can = !own && !locked && p.gold >= it.price
          return (
            <Card
              key={it.id}
              style={{
                width: '32%',
                gap: 4,
                borderColor: equipped ? colors.pink : colors.line,
                opacity: locked ? 0.6 : 1,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                {it.kind === 'character' ? (
                  <Body id={it.id.slice(5) as CharacterId} height={56} />
                ) : (
                  <T v="title" style={{ fontSize: 30 }}>
                    {it.kind === 'cart' ? '🛒' : it.kind === 'lantern' ? '🏮' : '✨'}
                  </T>
                )}
                <View style={{ flex: 1 }}>
                  <T v="body">{it.name}</T>
                  <T v="label">{it.kind.toUpperCase()}</T>
                </View>
              </View>
              {own ? (
                <Plate
                  label={equipped ? 'Equipped' : 'Equip'}
                  kind={equipped ? 'ghost' : 'pink'}
                  onPress={() => p.equip(it.id)}
                  style={{ minHeight: 34 }}
                />
              ) : locked ? (
                <T v="label" color={colors.muted} style={{ textAlign: 'center', paddingVertical: 10 }}>
                  LEVEL {it.level}
                </T>
              ) : (
                <Plate
                  label={`${it.price} Gold`}
                  kind={can ? 'pink' : 'ghost'}
                  disabled={!can}
                  onPress={() => p.buy(it.id)}
                  style={{ minHeight: 34 }}
                />
              )}
            </Card>
          )
        })}
      </View>
    </View>
  )
}

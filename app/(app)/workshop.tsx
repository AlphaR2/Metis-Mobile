import { ScrollView, View } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

import { colors } from '@/theme'
import { SHOP, usePlayer } from '@/features/player/store'
import { Body, Card, Gold, Hud, Plate, T } from '@/ui/kit'
import type { CharacterId } from '@/art'

/** Line icons for the items that have no character art. */
function ItemIcon({ kind }: { kind: string }) {
  const c = kind === 'lantern' ? colors.pinkLight : colors.cyan
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64">
      {kind === 'cart' ? (
        <>
          <Path d="M10 22h44l-6 20H16z" stroke={c} strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Path d="M6 16h6" stroke={c} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={22} cy={50} r={5} stroke={c} strokeWidth={3} fill="none" />
          <Circle cx={44} cy={50} r={5} stroke={c} strokeWidth={3} fill="none" />
        </>
      ) : kind === 'lantern' ? (
        <>
          <Path d="M26 10h12M32 10v6" stroke={c} strokeWidth={3} strokeLinecap="round" />
          <Rect x={20} y={16} width={24} height={34} rx={8} stroke={c} strokeWidth={3} fill="none" />
          <Path d="M32 26c4 4 4 10 0 14-4-4-4-10 0-14z" fill={colors.gold} />
          <Path d="M24 54h16" stroke={c} strokeWidth={3} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Path d="M8 48c12-2 22-10 30-22" stroke={c} strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d="M46 10l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={c} />
          <Circle cx={22} cy={42} r={2.5} fill={c} />
          <Circle cx={14} cy={47} r={2} fill={c} />
        </>
      )}
    </Svg>
  )
}

export default function Workshop() {
  const p = usePlayer()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <T v="h1">Workshop</T>
          <T v="small">Looks only. Nothing here changes your odds or payouts.</T>
        </View>
        <Hud>
          <Gold />
          <T v="num">{p.gold.toLocaleString()}</T>
        </Hud>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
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
                flexBasis: '40%',
                flexGrow: 1,
                gap: 8,
                alignItems: 'center',
                borderColor: equipped ? colors.cyan : colors.line,
                opacity: locked ? 0.6 : 1,
              }}
            >
              <View style={{ height: 92, justifyContent: 'center' }}>
                {it.kind === 'character' ? (
                  <Body id={it.id.slice(5) as CharacterId} height={88} />
                ) : (
                  <ItemIcon kind={it.kind} />
                )}
              </View>
              <View style={{ alignItems: 'center' }}>
                <T v="h2" numberOfLines={1}>
                  {it.name}
                </T>
                <T v="label">{it.kind.toUpperCase()}</T>
              </View>
              {own ? (
                <Plate
                  label={equipped ? 'Equipped' : 'Equip'}
                  kind={equipped ? 'ghost' : 'pink'}
                  onPress={() => p.equip(it.id)}
                  style={{ minHeight: 40, alignSelf: 'stretch' }}
                />
              ) : locked ? (
                <T v="label" color={colors.muted} style={{ textAlign: 'center', paddingVertical: 12 }}>
                  UNLOCKS AT LEVEL {it.level}
                </T>
              ) : (
                <Plate
                  label={`${it.price.toLocaleString()} Gold`}
                  kind={can ? 'pink' : 'ghost'}
                  disabled={!can}
                  onPress={() => p.buy(it.id)}
                  style={{ minHeight: 40, alignSelf: 'stretch' }}
                />
              )}
            </Card>
          )
        })}
      </View>
    </ScrollView>
  )
}

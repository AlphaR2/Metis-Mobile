import { Image } from 'expo-image'
import { View } from 'react-native'

import { art, characters, type CharacterId } from '@/art'

/** The cart with the full-body character standing in it (the cart front hides the legs) and a lantern. */
export function RiderCart({ id, width = 100, tint }: { id: CharacterId; width?: number; tint?: boolean }) {
  const k = width / 132
  const bodyH = 168 * k
  const bodyW = bodyH * characters[id].aspect
  const vis = 0.56
  return (
    <View style={{ width, height: 102 * k }}>
      <Image
        source={art.cart}
        style={{ position: 'absolute', left: 0, top: 0, width, height: 102 * k, tintColor: undefined }}
        contentFit="contain"
      />
      <View
        style={{
          position: 'absolute',
          left: 44 * k - bodyW / 2,
          top: 16 * k - bodyH * vis,
          width: bodyW,
          height: bodyH * vis,
          overflow: 'hidden',
        }}
      >
        <Image source={characters[id].body} style={{ width: bodyW, height: bodyH }} contentFit="contain" />
      </View>
      <Image
        source={art.lantern}
        style={{ position: 'absolute', left: 82 * k, top: -34 * k, width: 22 * k, height: 34 * k }}
        contentFit="contain"
      />
    </View>
  )
}

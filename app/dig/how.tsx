import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Cave, Page, Plate, T } from '@/ui/kit'
import { openPlay } from '@/features/dig/open-play'

const STEPS = [
  {
    icon: art.cart,
    title: 'The cart rides the price',
    body: 'Your cart follows the live price of a coin. It moves by itself. You cannot steer it, only guess where it goes.',
  },
  {
    icon: art.dynamite,
    title: 'Plant a charge ahead',
    body: 'Tap a block in front of the cart to plant a charge. Further from the rail pays more. A near block pays less.',
  },
  {
    icon: art.chest,
    title: 'Crack it, keep the treasure',
    body: 'If the price passes through your block, it cracks and pays. Coins, emeralds, diamonds, and rare relic chests.',
  },
]

export default function How() {
  const [i, setI] = useState(0)
  const mark = usePlayer((p) => p.markTour)
  const end = () => {
    mark()
    openPlay()
  }
  const st = STEPS[i]
  return (
    <Cave>
      <Page>
        <View style={{ flex: 1, justifyContent: 'center', gap: 28, paddingHorizontal: 8 }}>
          <View style={{ alignItems: 'center' }}>
            <Image source={st.icon} style={{ width: 260, height: 200 }} contentFit="contain" />
          </View>
          <View>
            <T v="label" color={colors.pinkLight}>
              HOW DIG WORKS · {i + 1} OF 3
            </T>
            <T v="h1" style={{ fontSize: 30, lineHeight: 34, marginTop: 6 }}>
              {st.title}
            </T>
            <T v="body" color="#C8C6E6" style={{ marginTop: 8 }}>
              {st.body}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 28 }}>
              <Pressable onPress={end}>
                <T v="small">Skip</T>
              </Pressable>
              <Plate
                label={i === 2 ? "Let's go" : 'Next'}
                onPress={() => (i === 2 ? end() : setI(i + 1))}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Page>
    </Cave>
  )
}

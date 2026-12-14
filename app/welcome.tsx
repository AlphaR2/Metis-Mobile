import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

import { art } from '@/art'
import { colors } from '@/theme'
import { Bar, T, goReplace } from '@/ui/kit'
import { usePlayer } from '@/features/player/store'

export default function Welcome() {
  const seen = usePlayer((p) => p.storySeen)
  const [p, setP] = useState(0)
  const bob = useSharedValue(0)
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 900 }), -1, true)
    const id = setInterval(() => setP((x) => Math.min(1, x + 0.04)), 100)
    return () => clearInterval(id)
  }, [bob])
  useEffect(() => {
    if (p >= 1) goReplace(seen ? '/link' : '/story')
  }, [p, seen])
  const cart = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value * -4 }] }))
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Image source={art.tunnel} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,7,20,0.35)' }]} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={art.mark} style={{ width: 84, height: 52, marginBottom: 8 }} contentFit="contain" />
        <T v="title" style={{ fontSize: 64, lineHeight: 68, letterSpacing: 6 }} color={colors.cyan}>
          METIS
        </T>
        <T v="label" color={colors.pinkLight} style={{ fontSize: 12, marginTop: 6 }}>
          PREDICTION MARKETS YOU CAN PLAY
        </T>
        <Animated.View style={[{ marginTop: 14 }, cart]}>
          <Image source={art.cart} style={{ width: 90, height: 70 }} contentFit="contain" />
        </Animated.View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center', gap: 6 }}>
        <View style={{ width: 260 }}>
          <Bar value={p} color={colors.pink} />
        </View>
        <T v="label" color={colors.muted}>
          LOADING THE MINES
        </T>
      </View>
    </View>
  )
}

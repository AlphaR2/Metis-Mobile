import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated'

import { art } from '@/art'
import { usePlayer } from '@/features/player/store'
import { colors } from '@/theme'
import { Cave, T } from '@/ui/kit'

/** The splash: the Metis mark on the night background, then on to wherever the player left off. */
export default function Welcome() {
  const onboarded = usePlayer((p) => p.onboarded)
  const startDone = usePlayer((p) => p.startDone)
  const storySeen = usePlayer((p) => p.storySeen)
  useEffect(() => {
    const next = onboarded ? (startDone ? '/markets' : '/start') : storySeen ? '/link' : '/story'
    const id = setTimeout(() => router.replace(next as never), 1800)
    return () => clearTimeout(id)
  }, [onboarded, startDone, storySeen])

  return (
    <Cave style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* two soft glows behind the mark: cyan on the left, pink on the right */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 280,
          height: 280,
          borderRadius: 140,
          backgroundColor: colors.cyan,
          opacity: 0.1,
          transform: [{ translateX: -70 }, { translateY: -20 }],
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 280,
          height: 280,
          borderRadius: 140,
          backgroundColor: colors.pink,
          opacity: 0.1,
          transform: [{ translateX: 70 }, { translateY: 20 }],
        }}
      />
      <Animated.View entering={FadeIn.duration(600)}>
        <Image source={art.mark} style={{ width: 150, height: 92 }} contentFit="contain" />
      </Animated.View>
      <Animated.View
        entering={FadeInUp.delay(350).duration(500)}
        style={{ alignItems: 'center', gap: 4, marginTop: 14 }}
      >
        <T v="title" style={{ letterSpacing: 6 }}>
          METIS
        </T>
        <T v="small" color={colors.cyan}>
          Make the call.
        </T>
      </Animated.View>
    </Cave>
  )
}

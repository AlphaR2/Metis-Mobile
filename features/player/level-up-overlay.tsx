import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'

import { art } from '@/art'
import { colors } from '@/theme'
import { Body, Gold, Plate, T, go } from '@/ui/kit'
import { usePlayer } from './store'
import { titleFor } from './progression'

/** Shows over any screen when the queue has a level-up. */
export function LevelUpOverlay() {
  const queue = usePlayer((p) => p.levelUpQueue)
  const character = usePlayer((p) => p.equipped.character)
  const name = usePlayer((p) => p.displayName)
  const pop = usePlayer((p) => p.popLevelUp)
  const up = queue[0]
  if (!up) return null
  const r = up.reward
  return (
    <Animated.View
      entering={FadeIn}
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: 'rgba(10,7,20,0.92)', flexDirection: 'row', alignItems: 'center', padding: 24, gap: 24 },
      ]}
    >
      <Animated.View entering={ZoomIn.springify()} style={{ flex: 0.8, alignItems: 'center' }}>
        <Body id={character} height={250} />
      </Animated.View>
      <View style={{ flex: 1.6 }}>
        <T v="label" color={colors.pinkLight}>
          LEVEL UP
        </T>
        <T v="title" color={colors.cyan}>
          LEVEL {up.level}
        </T>
        <T v="small" style={{ marginTop: 4 }}>
          Nice work{name ? `, ${name}` : ''}. You are now a {titleFor(up.level)}.
        </T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Reward icon={<Gold size={34} />} title={`+${r.gold} Gold`} sub="level reward" />
          {r.charges ? (
            <Reward
              icon={<Image source={art.dynamite} style={{ width: 34, height: 34 }} contentFit="contain" />}
              title={`+${r.charges} charges`}
              sub="free practice charges"
            />
          ) : null}
          {r.unlock ? (
            <Reward
              icon={<Image source={art.chest} style={{ width: 34, height: 34 }} contentFit="contain" />}
              title={r.unlock}
              sub="unlocked"
            />
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, maxWidth: 420 }}>
          <Plate label="Keep digging" onPress={() => pop()} style={{ flex: 1 }} />
          <Plate
            label="See rewards"
            kind="ghost"
            onPress={() => {
              pop()
              go('/progress')
            }}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </Animated.View>
  )
}

function Reward({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <View
      style={{
        width: 140,
        height: 92,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: colors.lineStrong,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
      }}
    >
      {icon}
      <T v="h2" style={{ fontSize: 14 }}>
        {title}
      </T>
      <T v="small" style={{ fontSize: 10 }}>
        {sub}
      </T>
    </View>
  )
}

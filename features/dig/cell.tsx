/* eslint-disable react-hooks/immutability, react-hooks/set-state-in-effect --
   Cell reactions drive reanimated shared values from effects on purpose. */
import { Image } from 'expo-image'
import { memo, useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'

import { art } from '@/art'
import type { Charge } from '@/data/dig-engine'
import { TIERS, tierFor, type Tier } from '@/features/player/progression'
import { colors } from '@/theme'
import { T, fmt } from '@/ui/kit'

const TIER_STYLE: Record<Tier, { fill: string }> = {
  coin: { fill: 'rgba(255,255,255,0.025)' },
  emerald: { fill: 'rgba(0,247,255,0.07)' },
  diamond: { fill: 'rgba(255,0,135,0.10)' },
  relic: { fill: 'rgba(255,201,58,0.12)' },
}
const TIER_ART = { coin: art.coins, emerald: art.emerald, diamond: art.diamond, relic: art.chest } as const
const ANGLES = [-150, -110, -70, -30, 15, 165]

export interface CellProps {
  c: number
  r: number
  m: number
  w: number
  h: number
  /** Planting still allowed on this column. */
  open: boolean
  /** Columns ahead of the cart (negative = already passed). */
  dist: number
  armed?: Charge
  /** The most recent settled charge on this cell, if any. */
  settled?: Charge
  /** This cell is where its column's average price landed. */
  landed: boolean
  onPress: (c: number, r: number) => void
}

export const Cell = memo(function Cell({ c, r, m, w, h, open, dist, armed, settled, landed, onPress }: CellProps) {
  const tier = tierFor(m)
  const st = TIER_STYLE[tier]
  const res = settled?.state
  const pop = useSharedValue(1)
  const shake = useSharedValue(0)
  const flash = useSharedValue(0)
  const burst = useSharedValue(0)

  const isArmed = !!armed
  useEffect(() => {
    if (isArmed) pop.value = withSequence(withTiming(0.88, { duration: 70 }), withSpring(1, { damping: 8 }))
  }, [isArmed, pop])

  useEffect(() => {
    if (res === 'hit') {
      pop.value = withSequence(withTiming(1.22, { duration: 150 }), withSpring(1, { damping: 6 }))
      flash.value = withSequence(withTiming(1, { duration: 100 }), withTiming(0.35, { duration: 900 }))
      burst.value = 0
      burst.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })
    } else if (res === 'miss') {
      shake.value = withSequence(
        withTiming(-7, { duration: 50 }),
        withRepeat(withTiming(7, { duration: 80 }), 5, true),
        withTiming(0, { duration: 50 }),
      )
      flash.value = withSequence(withTiming(1, { duration: 100 }), withDelay(300, withTiming(0.5, { duration: 600 })))
    }
  }, [res, pop, shake, flash, burst])

  const box = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: pop.value }] }))
  const wash = useAnimatedStyle(() => ({ opacity: flash.value }))

  const dim = dist < 0 ? (settled || landed ? 1 : 0.35) : open ? 1 : 0.6
  const label = m >= 10 ? Math.round(m) : m.toFixed(1)

  return (
    <Pressable
      onPress={() => onPress(c, r)}
      style={{ position: 'absolute', left: c * w, top: -(r + 1) * h, width: w, height: h, opacity: dim }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          box,
          { borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: st.fill },
        ]}
      >
        {armed ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderWidth: 2.5, borderColor: colors.pink, backgroundColor: 'rgba(255,0,135,0.28)' },
            ]}
          />
        ) : landed && dist < 0 ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderWidth: 2, borderColor: colors.cyan, backgroundColor: 'rgba(0,247,255,0.10)' },
            ]}
          />
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            wash,
            { backgroundColor: res === 'hit' ? 'rgba(0,247,255,0.55)' : 'rgba(255,59,59,0.5)' },
          ]}
        />
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          {res === 'hit' && settled?.tier ? (
            <View style={styles.row}>
              <Image source={TIER_ART[settled.tier]} style={{ width: h * 0.5, height: h * 0.5 }} contentFit="contain" />
              <T v="num" color={colors.cyan} style={{ fontSize: 15 }}>
                +${fmt((settled.payout ?? 0) - settled.stake)}
              </T>
            </View>
          ) : res === 'miss' ? (
            <View style={styles.row}>
              <T v="h2" color={colors.loss} style={{ fontSize: 22 }}>
                ✕
              </T>
              <T v="num" color={colors.loss} style={{ fontSize: 14 }}>
                −${fmt(settled?.stake ?? 0)}
              </T>
            </View>
          ) : armed ? (
            <View style={{ alignItems: 'center' }}>
              <T v="num" color="#fff" style={{ fontSize: 16 }}>
                {armed.multiplier.toFixed(1)}x
              </T>
              <T v="label" color={colors.pinkLight} style={{ fontSize: 9 }}>
                ${armed.stake} PLANTED
              </T>
            </View>
          ) : (
            <View style={styles.row}>
              {tier !== 'coin' ? (
                <Image source={TIER_ART[tier]} style={{ width: h * 0.3, height: h * 0.3 }} contentFit="contain" />
              ) : null}
              <T v="num" color="#fff" style={{ fontSize: 16 }}>
                {label}x
              </T>
            </View>
          )}
        </View>
        {res === 'hit' ? <Burst progress={burst} tier={settled?.tier ?? 'coin'} /> : null}
        {res === 'hit' ? (
          <Rise progress={burst} text={`+$${fmt((settled?.payout ?? 0) - (settled?.stake ?? 0))}`} h={h} />
        ) : null}
      </Animated.View>
    </Pressable>
  )
})

/** Big payout number that floats up out of a winning cell, clear of the cart. */
function Rise({ progress, text, h }: { progress: { value: number }; text: string; h: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.75 ? 1 : (1 - progress.value) * 4,
    transform: [{ translateY: -h * 0.4 - progress.value * h * 1.1 }, { scale: 1 + 0.5 * (1 - progress.value) }],
  }))
  return (
    <Animated.View style={[styles.rise, style]} pointerEvents="none">
      <T v="h1" color={colors.cyan} style={{ fontSize: 26 }}>
        {text}
      </T>
    </Animated.View>
  )
}

function Burst({ progress, tier }: { progress: { value: number }; tier: Tier }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
      {ANGLES.map((a) => (
        <Particle key={a} angle={a} progress={progress} src={TIER_ART[tier]} />
      ))}
    </View>
  )
}

function Particle({ angle, progress, src }: { angle: number; progress: { value: number }; src: number }) {
  const rad = (angle * Math.PI) / 180
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: Math.cos(rad) * 70 * progress.value },
      { translateY: Math.sin(rad) * 50 * progress.value - 26 * progress.value },
      { scale: 0.6 + 0.5 * (1 - progress.value) },
    ],
  }))
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Image source={src} style={{ width: 22, height: 22 }} contentFit="contain" />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rise: { position: 'absolute', alignSelf: 'center', top: 0, zIndex: 10 },
})

import { Image } from 'expo-image'
import { router, usePathname } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { art, characters, type CharacterId } from '@/art'
import { colors, fonts, radius } from '@/theme'
import { usePlayer } from '@/features/player/store'

export const go = (p: string) => router.push(p as never)
export const goReplace = (p: string) => router.replace(p as never)

export const fmt = (n: number, d = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

type Variant = 'title' | 'h1' | 'h2' | 'body' | 'small' | 'label' | 'num'
const V: Record<Variant, TextStyle> = {
  title: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44 },
  h1: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28 },
  h2: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20 },
  body: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.semi, fontSize: 11, lineHeight: 15, color: colors.muted },
  label: { fontFamily: fonts.heavy, fontSize: 9, letterSpacing: 1.4, color: colors.faint },
  num: { fontFamily: fonts.display, fontSize: 14 },
}

export function T({
  v = 'body',
  color,
  style,
  children,
  ...rest
}: {
  v?: Variant
  color?: string
  style?: StyleProp<TextStyle>
  children: ReactNode
  numberOfLines?: number
  onPress?: () => void
}) {
  return (
    <Text {...rest} maxFontSizeMultiplier={1} style={[{ color: colors.text }, V[v], color ? { color } : null, style]}>
      {children}
    </Text>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>
}

/** The main button. Pink for the primary action, outline for the rest. */
export function Plate({
  label,
  onPress,
  kind = 'pink',
  icon,
  style,
  disabled,
}: {
  label: string
  onPress?: () => void
  kind?: 'pink' | 'ghost'
  icon?: ReactNode
  style?: StyleProp<ViewStyle>
  disabled?: boolean
}) {
  const pink = kind === 'pink'
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.plate,
        pink ? s.platePink : s.plateGhost,
        pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {icon}
      <Text
        maxFontSizeMultiplier={1}
        style={{ fontFamily: fonts.display, fontSize: 15, color: pink ? colors.onPink : colors.text }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function Hud({
  children,
  style,
  onPress,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  onPress?: () => void
}) {
  const body = <View style={[s.hud, style]}>{children}</View>
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body
}

export function Bar({ value, color = colors.cyan, height = 6 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
      <View
        style={{
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          height: '100%',
          backgroundColor: color,
          borderRadius: height / 2,
        }}
      />
    </View>
  )
}

export function Chip({ children, color = colors.cyan }: { children: ReactNode; color?: string }) {
  return (
    <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.display, fontSize: 10, letterSpacing: 1.2, color }}>
      {children}
    </Text>
  )
}

export function Face({ id, size = 36, ring = colors.pink }: { id: CharacterId; size?: number; ring?: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: ring,
        overflow: 'hidden',
        backgroundColor: '#241640',
      }}
    >
      <Image source={characters[id].face} style={{ width: '100%', height: '100%' }} contentFit="contain" />
    </View>
  )
}

/** Full-body character, sized by height. */
export function Body({ id, height, style }: { id: CharacterId; height: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height, width: height * characters[id].aspect }, style]}>
      <Image source={characters[id].body} style={{ width: '100%', height: '100%' }} contentFit="contain" />
    </View>
  )
}

export function Gold({ size = 16 }: { size?: number }) {
  return <Image source={art.coins} style={{ width: size, height: size }} contentFit="contain" />
}

/** Cave backdrop with a dark wash. */
export function Cave({
  dim = 0.82,
  image = false,
  children,
  style,
}: {
  dim?: number
  /** Cave artwork behind the screen. Only splash and hero screens use it; the rest are a flat colour. */
  image?: boolean
  children?: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {image ? (
        <>
          <Image source={art.bg} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(10,7,20,${dim})` }]} pointerEvents="none" />
        </>
      ) : null}
      {children}
    </View>
  )
}

const TABS = [
  ['Games', '/games'],
  ['Profile', '/profile'],
  ['Vault', '/vault'],
  ['Leaderboard', '/leaderboard'],
  ['Settings', '/settings'],
] as const

/** Top bar for the main app: back, tabs, balance. */
export function TopBar({ back }: { back?: boolean }) {
  const path = usePathname()
  const mode = usePlayer((p) => p.mode)
  const usdc = usePlayer((p) => p.usdc)
  const practice = usePlayer((p) => p.practice)
  return (
    <View style={s.top}>
      <Image source={art.mark} style={{ width: 34, height: 21 }} contentFit="contain" />
      {back ? (
        <Hud
          style={{ width: 32, paddingHorizontal: 0, justifyContent: 'center' }}
          onPress={() => (router.canGoBack() ? router.back() : goReplace('/games'))}
        >
          <T v="h2">‹</T>
        </Hud>
      ) : null}
      <View style={s.tabs}>
        {TABS.map(([name, href]) => {
          const on = path === href
          return (
            <Pressable
              key={name}
              onPress={() => goReplace(href)}
              style={[s.tab, on && { backgroundColor: colors.pink }]}
            >
              <Text
                maxFontSizeMultiplier={1}
                style={{ fontFamily: fonts.bold, fontSize: 12, color: on ? '#fff' : colors.muted }}
              >
                {name}
              </Text>
            </Pressable>
          )
        })}
      </View>
      <View style={{ flex: 1 }} />
      <Hud onPress={() => go('/wallet')}>
        <T v="num">{mode === 'real' ? `$${fmt(usdc)}` : `${fmt(practice, 0)} play`}</T>
      </Hud>
    </View>
  )
}

/** Safe-area wrapper that pads the sides for landscape (notch) and keeps content inside. */
export function Page({ children, top = true }: { children: ReactNode; top?: boolean }) {
  const i = useSafeAreaInsets()
  return (
    <View
      style={{
        flex: 1,
        paddingLeft: Math.max(i.left, 12),
        paddingRight: Math.max(i.right, 12),
        paddingTop: top ? Math.max(i.top, 8) : 0,
        paddingBottom: Math.max(i.bottom, 8),
      }}
    >
      {children}
    </View>
  )
}

/** Ticks every `ms`. */
export function useTicker(ms: number) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), ms)
    return () => clearInterval(id)
  }, [ms])
  return n
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  plate: {
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  platePink: { backgroundColor: colors.pink, borderWidth: 1, borderColor: colors.pinkLight },
  plateGhost: { backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.lineStrong },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  tabs: {
    flexDirection: 'row',
    gap: 2,
    padding: 2,
    borderRadius: 16,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  tab: { paddingHorizontal: 12, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
})

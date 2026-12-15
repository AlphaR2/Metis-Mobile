import { Image } from 'expo-image'
import { router, usePathname } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'

import { art, characters, type CharacterId } from '@/art'
import { colors, fonts, radius } from '@/theme'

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

/** The main button. Ice white for the primary action, outline for the rest. */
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
        style={{ fontFamily: fonts.display, fontSize: 15, color: pink ? colors.onPrimary : colors.text }}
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

/** The flat app background. One colour on every screen, so the App and the Game read as one product. */
export function Cave({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: colors.bg }, style]}>{children}</View>
}

/** True when the phone is held upright. Screens use it to stack columns. */
export function useIsPortrait() {
  const { width, height } = useWindowDimensions()
  return height > width
}

const MORE = [
  ['Wallet', '/wallet'],
  ['Profile', '/profile'],
  ['Vault', '/vault'],
  ['Leaderboard', '/leaderboard'],
  ['Settings', '/settings'],
] as const

export const GAME_PATHS = ['/games', '/daily', '/jobs', '/currencies', '/progress', '/workshop', '/leaderboard']

/** The Metis mark and wordmark. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Image source={art.mark} style={{ width: size * 1.6, height: size }} contentFit="contain" />
      <Text
        maxFontSizeMultiplier={1}
        style={{ fontFamily: fonts.display, fontSize: size * 0.86, letterSpacing: size * 0.16, color: colors.text }}
      >
        METIS
      </Text>
    </View>
  )
}

/** Header for the main app: logo (or back), a right slot, and a menu for the rest of the app. */
export function TopBar({ back, right }: { back?: boolean; right?: ReactNode }) {
  const path = usePathname()
  const [menu, setMenu] = useState(false)
  const home = GAME_PATHS.includes(path) ? '/games' : '/markets'
  const moreOn = MORE.some(([, href]) => path === href)
  return (
    <View style={s.top}>
      {back ? (
        <Pressable
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : goReplace(home))}
          style={s.iconBtn}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path
              d="M15 5l-7 7 7 7"
              stroke={colors.text}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>
      ) : (
        <Logo />
      )}
      <View style={{ flex: 1 }} />
      {right}
      <Pressable
        onPress={() => setMenu(true)}
        accessibilityLabel="Menu"
        style={[s.iconBtn, moreOn && { borderColor: colors.text }]}
      >
        {[0, 1, 2].map((k) => (
          <View key={k} style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: colors.text }} />
        ))}
      </Pressable>
      <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={s.scrim} onPress={() => setMenu(false)}>
          <View style={s.menu}>
            {MORE.map(([name, href]) => (
              <Pressable
                key={name}
                onPress={() => {
                  setMenu(false)
                  go(href)
                }}
                style={s.menuRow}
              >
                <T v="body" style={{ fontSize: 15 }} color={path === href ? colors.cyan : colors.text}>
                  {name}
                </T>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  )
}

const TAB_ICONS = {
  App: 'M3 20h18M6 16v-5M11 16V6M16 16v-8',
  Game: 'M12 3l8 9-8 9-8-9z',
} as const

/** The two buttons everything starts from: App (markets on devnet) and Game (Dig and what comes next). */
export function TabBar() {
  const path = usePathname()
  const inGame = GAME_PATHS.includes(path)
  return (
    <View style={s.tabBar}>
      {(
        [
          ['App', '/markets', !inGame],
          ['Game', '/games', inGame],
        ] as const
      ).map(([name, href, on]) => (
        <Pressable
          key={name}
          accessibilityRole="tab"
          accessibilityState={{ selected: on }}
          onPress={() => goReplace(href)}
          style={[s.tabBtn, on && { backgroundColor: colors.primary }]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path
              d={TAB_ICONS[name]}
              stroke={on ? colors.onPrimary : colors.soft}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text
            maxFontSizeMultiplier={1}
            style={{ fontFamily: fonts.display, fontSize: 15, color: on ? colors.onPrimary : colors.soft }}
          >
            {name}
          </Text>
        </Pressable>
      ))}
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
        paddingLeft: Math.max(i.left, 16),
        paddingRight: Math.max(i.right, 16),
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
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  platePink: { backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.primary },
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
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, marginBottom: 4 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#150F2B',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    height: 64,
    marginHorizontal: 4,
    marginTop: 8,
    borderRadius: 22,
    backgroundColor: colors.sheet,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  tabBtn: { flex: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  scrim: { flex: 1, backgroundColor: 'rgba(5,3,12,0.6)', alignItems: 'flex-end', paddingTop: 70, paddingRight: 16 },
  menu: {
    width: 220,
    borderRadius: radius.lg,
    backgroundColor: colors.sheet,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    overflow: 'hidden',
  },
  menuRow: { height: 52, paddingHorizontal: 18, justifyContent: 'center' },
})

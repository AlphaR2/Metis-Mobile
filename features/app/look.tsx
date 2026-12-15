/** Shared pieces for the App and Game tabs: image shades, team badges, sparklines, section headers. */
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import Svg, { Defs, LinearGradient, Polyline, Rect, Stop } from 'react-native-svg'

import { getFeed } from '@/data'
import { colors, fonts } from '@/theme'
import { T } from '@/ui/kit'

let gid = 0

/** A dark gradient over a picture so text on it stays readable. `from` is the top opacity, `to` the bottom. */
export function Shade({ from = 0.1, to = 0.92, color = '#0A0714' }: { from?: number; to?: number; color?: string }) {
  const [id] = useState(() => `shade${++gid}`)
  return (
    <Svg style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={from} />
          <Stop offset="1" stopColor={color} stopOpacity={to} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  )
}

const BADGE = ['#00F7FF', '#FF7DB0', '#FFC93A', '#7CF29A', '#B8A8FF', '#FF9F5A']

/** A round badge with a team's initials, coloured from its name so the same team always looks the same. */
/** Team crests come from football-data.org's image host only; anything else falls back to initials. */
const crestOk = (u?: string | null): u is string => !!u && /^https:\/\/crests\.football-data\.org\//.test(u)

export function Badge({ name, size = 36, crest }: { name: string; size?: number; crest?: string | null }) {
  const [broken, setBroken] = useState(false)
  if (crestOk(crest) && !broken) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#F4F1FA',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Image
          source={{ uri: crest }}
          style={{ width: size * 0.72, height: size * 0.72 }}
          contentFit="contain"
          onError={() => setBroken(true)}
          accessibilityLabel={`${name} crest`}
        />
      </View>
    )
  }
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const words = name
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')
    .filter(Boolean)
  const init = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase()
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: BADGE[h % BADGE.length],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T v="num" color="#0A0714" style={{ fontSize: size * 0.36, fontFamily: fonts.bold }}>
        {init}
      </T>
    </View>
  )
}

export function Section({ title, right, dot }: { title: string; right?: ReactNode; dot?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 10, gap: 8 }}>
      {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} /> : null}
      <T v="h2" style={{ flex: 1, fontSize: 17 }}>
        {title}
      </T>
      {right}
    </View>
  )
}

export function Pill({
  label,
  on,
  onPress,
  style,
}: {
  label: string
  on?: boolean
  onPress?: () => void
  style?: StyleProp<ViewStyle>
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        {
          height: 36,
          paddingHorizontal: 14,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: on ? colors.cyan : colors.lineStrong,
          backgroundColor: on ? colors.cyanSoft : 'transparent',
        },
        style,
      ]}
    >
      <T v="body" color={on ? colors.cyan : colors.soft}>
        {label}
      </T>
    </Pressable>
  )
}

// ---- price history for sparklines, collected from the live CoinGecko feed while the app is open ----
const hist = new Map<string, number[]>()
const lastAt = new Map<string, number>()
let started = false
function startHistory() {
  if (started) return
  started = true
  getFeed().subscribe((id, p, t) => {
    if (t - (lastAt.get(id) ?? 0) < 3000) return
    lastAt.set(id, t)
    const h = hist.get(id) ?? []
    h.push(p)
    if (h.length > 40) h.shift()
    hist.set(id, h)
  })
}

/** Recent prices of a coin (oldest first), refreshed every few seconds. */
export function useHistory(coinId: string) {
  const [data, setData] = useState<number[]>([])
  useEffect(() => {
    startHistory()
    const read = () => {
      const now = getFeed().price(coinId)
      const h = hist.get(coinId) ?? []
      setData(!h.length ? (now ? [now] : []) : h[h.length - 1] === now || !now ? [...h] : [...h, now])
    }
    read()
    const id = setInterval(read, 1500)
    return () => clearInterval(id)
  }, [coinId])
  return data
}

export function Spark({
  data,
  width,
  height,
  color,
}: {
  data: number[]
  width: number
  height: number
  color: string
}) {
  if (data.length < 2) {
    return (
      <Svg width={width} height={height}>
        <Polyline
          points={`0,${height / 2} ${width},${height / 2}`}
          stroke={colors.faint}
          strokeWidth={2}
          strokeDasharray="4 4"
          fill="none"
        />
      </Svg>
    )
  }
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const span = hi - lo || hi * 0.0001 || 1
  const pts = data
    .map(
      (v, i) =>
        `${((i / (data.length - 1)) * width).toFixed(1)},${(height - 2 - ((v - lo) / span) * (height - 4)).toFixed(1)}`,
    )
    .join(' ')
  return (
    <Svg width={width} height={height}>
      <Polyline points={pts} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export const priceText = (p: number) =>
  !p
    ? '…'
    : p >= 1000
      ? `$${p.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
      : p >= 1
        ? `$${p.toFixed(2)}`
        : `$${p.toPrecision(3)}`

/**
 * The Dig board, drawn with Skia on the GPU.
 *
 * Everything that moves (scroll, price line, head, camera, effects) runs on the UI thread from one frame clock,
 * so it stays smooth while React only re-renders the cell window about once a second.
 *
 * Screen time runs DELAY seconds behind the wall clock so the line always has a next price sample to glide
 * toward; settlement uses the same delayed clock, so a reaction fires exactly when the drawn head reaches a cell.
 */
import {
  BlurMask,
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  RoundedRect,
  Skia,
  Text,
  useFont,
  vec,
  type SkFont,
} from '@shopify/react-native-skia'
import { memo, useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'

import { colOf, colStart, LOCK_SECS, type Charge, type DigSession } from '@/data/dig-engine'
import { tierFor, type Tier } from '@/features/player/progression'

import { DELAY, type BoardProps, type Effect } from './board-types'

const C = {
  bgTop: '#160A33',
  bgBottom: '#06030E',
  grid: 'rgba(160,140,255,0.13)',
  cyan: '#00F7FF',
  pink: '#FF0087',
  pinkLight: '#FF7DB0',
  gold: '#FFC93A',
  loss: '#FF3B3B',
  text: '#F4FFFE',
}
const TIER_TEXT: Record<Tier, string> = { coin: '#D9E7FF', emerald: C.cyan, diamond: '#FF4FB0', relic: C.gold }
const TIER_FILL: Record<Tier, string> = {
  coin: 'rgba(120,110,255,0.05)',
  emerald: 'rgba(0,247,255,0.09)',
  diamond: 'rgba(255,0,135,0.12)',
  relic: 'rgba(255,201,58,0.13)',
}

export default function DigBoard({ session, width: W, height: H, top, bottom, version, effects, onCell }: BoardProps) {
  const { grid } = session
  // Held upright the board is tall and narrow: fewer columns ahead, more rows of price.
  const portrait = H > W
  const COLS = portrait ? 4 : 5
  const ROWS = portrait ? 7 : 6
  const headX = Math.round(W * (portrait ? 0.22 : 0.27))
  const colW = (W - headX) / COLS
  const plotH = H - top - bottom
  const rowH = plotH / ROWS
  const midY = top + plotH / 2
  const pps = colW / grid.colSecs
  const t0 = grid.t0

  const font = useFont(require('@expo-google-fonts/chakra-petch/700Bold/ChakraPetch_700Bold.ttf'), 16)
  const small = useFont(require('@expo-google-fonts/chakra-petch/700Bold/ChakraPetch_700Bold.ttf'), 10)
  const big = useFont(require('@expo-google-fonts/chakra-petch/700Bold/ChakraPetch_700Bold.ttf'), 26)

  // ---- UI-thread state ----
  const samples = useSharedValue<number[]>([])
  const clock = useSharedValue(Date.now() / 1000 - DELAY)
  const head = useSharedValue(0)
  const cam = useSharedValue(0)
  const [camRow, setCamRow] = useState(0)

  useEffect(() => {
    const flat: number[] = []
    for (const s of session.samples) flat.push(s.t, (s.p - grid.anchor) / grid.band)
    samples.value = flat
  }, [version, session, grid, samples])

  useFrameCallback(() => {
    'worklet'
    const td = Date.now() / 1000 - DELAY
    clock.value = td
    const s = samples.value
    const n = s.length / 2
    if (n === 0) return
    let pr = s[(n - 1) * 2 + 1]
    for (let i = n - 1; i >= 0; i--) {
      if (s[i * 2] <= td) {
        if (i < n - 1) {
          const ta = s[i * 2]
          const tb = s[(i + 1) * 2]
          const k = Math.min(1, Math.max(0, (td - ta) / Math.max(tb - ta, 0.001)))
          const e = k * k * (3 - 2 * k)
          pr = s[i * 2 + 1] + (s[(i + 1) * 2 + 1] - s[i * 2 + 1]) * e
        } else pr = s[i * 2 + 1]
        break
      }
    }
    head.value = pr
    // Camera holds still while the price stays in the middle rows, then glides.
    const d = pr + 0.5 - cam.value
    if (d > 1.2) cam.value += (d - 1.2) * 0.08
    else if (d < -1.2) cam.value += (d + 1.2) * 0.08
  })

  useAnimatedReaction(
    () => Math.round(cam.value),
    (v, prev) => {
      if (v !== prev) runOnJS(setCamRow)(v)
    },
  )

  // ---- derived geometry ----
  const worldTransform = useDerivedValue(() => [
    { translateX: headX - (clock.value - t0) * pps },
    { translateY: midY + cam.value * rowH },
  ])
  const headY = useDerivedValue(() => midY + (cam.value - head.value) * rowH)

  const line = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make()
    const s = samples.value
    const td = clock.value
    const n = s.length / 2
    let started = false
    let px = 0
    let py = 0
    for (let i = 0; i < n; i++) {
      const t = s[i * 2]
      if (t < td - 40 || t > td) continue
      const x = headX + (t - td) * pps
      const y = midY + (cam.value - s[i * 2 + 1]) * rowH
      if (!started) {
        p.moveTo(x, y)
        started = true
      } else p.quadTo(px, py, (px + x) / 2, (py + y) / 2)
      px = x
      py = y
    }
    const hy = midY + (cam.value - head.value) * rowH
    if (started) p.quadTo(px, py, headX, hy)
    else p.moveTo(headX, hy)
    return p.detach()
  })
  const area = useDerivedValue(() => {
    const b = line.value.getBounds()
    const p = Skia.PathBuilder.MakeFromPath(line.value)
    p.lineTo(headX, top + plotH)
    p.lineTo(b.x, top + plotH)
    p.close()
    return p.detach()
  })
  const pulse = useDerivedValue(() => 9 + ((clock.value * 1.6) % 1) * 16)
  const pulseOpacity = useDerivedValue(() => 1 - ((clock.value * 1.6) % 1))
  const tagLine = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make()
    p.moveTo(headX, headY.value)
    p.lineTo(W, headY.value)
    return p.detach()
  })

  // ---- cell window (React, ~1 Hz) ----
  const td = Date.now() / 1000 - DELAY
  const curCol = colOf(grid, td)
  const cells = useMemo(() => {
    const out: CellModel[] = []
    for (let c = Math.max(0, curCol - 3); c <= curCol + COLS + 1; c++) {
      const open =
        colStart(grid, c) - td >= (session.lockSecs ?? LOCK_SECS) && colStart(grid, c) < (session.endsAt ?? Infinity)
      for (let r = camRow - ROWS + 1; r <= camRow + ROWS; r++) {
        const armed = session.charges.find((x) => x.col === c && x.row === r && x.state === 'armed')
        let settled: Charge | undefined
        for (let i = session.charges.length - 1; i >= 0; i--) {
          const x = session.charges[i]
          if (x.col === c && x.row === r && x.state !== 'armed') {
            settled = x
            break
          }
        }
        out.push({
          c,
          r,
          m: session.multiplier(td, c, r),
          open,
          past: c < curCol,
          armed,
          settled,
          landed: session.landed[c] === r,
          gold: session.gold?.[c] === r,
        })
      }
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, camRow, curCol, session])

  const onPress = (x: number, y: number) => {
    const now = Date.now() / 1000 - DELAY
    const c = Math.floor((x - headX) / colW + (now - t0) / grid.colSecs)
    const r = Math.floor(cam.value + (midY - y) / rowH)
    onCell(c, r)
  }

  const gridLines = useMemo(() => {
    const p = Skia.PathBuilder.Make()
    const c0 = Math.max(0, curCol - 3)
    const c1 = curCol + COLS + 2
    const r0 = camRow - ROWS
    const r1 = camRow + ROWS + 1
    for (let c = c0; c <= c1; c++) {
      p.moveTo(c * colW, -r1 * rowH)
      p.lineTo(c * colW, -r0 * rowH)
    }
    for (let r = r0; r <= r1; r++) {
      p.moveTo(c0 * colW, -r * rowH)
      p.lineTo(c1 * colW, -r * rowH)
    }
    return p.detach()
  }, [curCol, camRow, colW, rowH])

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }}>
      <Canvas style={{ width: W, height: H }} pointerEvents="none">
        {/* backdrop */}
        <Rect x={0} y={0} width={W} height={H}>
          <LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={[C.bgTop, C.bgBottom]} />
        </Rect>
        <Circle cx={W * 0.82} cy={top} r={W * 0.45}>
          <RadialGradient c={vec(W * 0.82, top)} r={W * 0.45} colors={['rgba(255,0,135,0.16)', 'rgba(255,0,135,0)']} />
        </Circle>
        <Circle cx={W * 0.1} cy={H} r={W * 0.4}>
          <RadialGradient c={vec(W * 0.1, H)} r={W * 0.4} colors={['rgba(0,247,255,0.10)', 'rgba(0,247,255,0)']} />
        </Circle>

        {/* world: cells, grid, effects */}
        <Group clip={{ x: 0, y: top, width: W, height: plotH }}>
          <Group transform={worldTransform}>
            {cells.map((m) => (
              <CellView key={`${m.c}:${m.r}`} m={m} w={colW} h={rowH} font={font} small={small} />
            ))}
            <Path path={gridLines} style="stroke" strokeWidth={1} color={C.grid} />
            {effects.map((e) => (
              <EffectView key={e.id} e={e} w={colW} h={rowH} font={big} />
            ))}
          </Group>

          {/* the past is dimmed */}
          <Rect x={0} y={top} width={headX} height={plotH}>
            <LinearGradient start={vec(0, 0)} end={vec(headX, 0)} colors={['rgba(6,3,14,0.85)', 'rgba(6,3,14,0.35)']} />
          </Rect>

          {/* price line */}
          <Path path={area} style="fill">
            <LinearGradient
              start={vec(0, top)}
              end={vec(0, top + plotH)}
              colors={['rgba(0,247,255,0.22)', 'rgba(0,247,255,0)']}
            />
          </Path>
          <Path
            path={line}
            style="stroke"
            strokeWidth={9}
            color="rgba(0,247,255,0.45)"
            strokeCap="round"
            strokeJoin="round"
          >
            <BlurMask blur={9} style="normal" />
          </Path>
          <Path path={line} style="stroke" strokeWidth={3} color={C.cyan} strokeCap="round" strokeJoin="round" />

          {/* now line and price tag */}
          <Line p1={vec(headX, top)} p2={vec(headX, top + plotH)} color="rgba(255,125,176,0.35)" strokeWidth={1}>
            <DashPathEffect intervals={[4, 5]} />
          </Line>
          <Path path={tagLine} style="stroke" strokeWidth={1} color="rgba(0,247,255,0.5)">
            <DashPathEffect intervals={[3, 4]} />
          </Path>
        </Group>

        {/* head */}
        <Circle cx={headX} cy={headY} r={pulse} color={C.cyan} style="stroke" strokeWidth={2} opacity={pulseOpacity} />
        <Circle cx={headX} cy={headY} r={11} color="rgba(0,247,255,0.55)">
          <BlurMask blur={8} style="normal" />
        </Circle>
        <Circle cx={headX} cy={headY} r={6} color="#FFFFFF" />
        <Circle cx={headX} cy={headY} r={6} color={C.cyan} style="stroke" strokeWidth={2} />
      </Canvas>
      {/* Touch layer above the canvas: the browser canvas swallows presses otherwise. */}
      <Pressable
        style={{ position: 'absolute', left: 0, top, width: W, height: plotH }}
        onPress={(e) => onPress(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      />
    </View>
  )
}

interface CellModel {
  c: number
  r: number
  m: number
  open: boolean
  past: boolean
  armed?: Charge
  settled?: Charge
  landed: boolean
  /** Gold vein: this settled cell was the column's gold cell. */
  gold: boolean
}

const CellView = memo(function CellView({
  m,
  w,
  h,
  font,
  small,
}: {
  m: CellModel
  w: number
  h: number
  font: SkFont | null
  small: SkFont | null
}) {
  const x = m.c * w
  const y = -(m.r + 1) * h
  const far = m.m >= 50 && !m.armed && !m.settled
  const tier = tierFor(m.m)
  const pad = 3
  const res = m.settled?.state
  const goldHit = res === 'hit' && !!m.settled?.gold
  const label = m.armed
    ? `${m.armed.multiplier.toFixed(1)}x`
    : res === 'hit'
      ? `+$${((m.settled!.payout ?? 0) - m.settled!.stake).toFixed(2)}`
      : res === 'miss'
        ? 'MISS'
        : far
          ? '50x+'
          : `${m.m >= 10 ? Math.round(m.m) : m.m.toFixed(1)}x`
  const tw = font ? font.measureText(label).width : 0
  const textColor = far
    ? 'rgba(200,190,255,0.22)'
    : m.armed
      ? '#FFFFFF'
      : res === 'hit'
        ? goldHit
          ? '#1A1200'
          : '#04121A'
        : res === 'miss'
          ? C.loss
          : TIER_TEXT[tier]
  const alpha = m.past && !m.settled && !m.landed && !m.gold ? 0.35 : m.open || m.armed || m.settled ? 1 : 0.5
  return (
    <Group opacity={alpha}>
      {far ? null : <Rect x={x} y={y} width={w} height={h} color={TIER_FILL[tier]} />}
      {m.armed ? (
        <>
          <RoundedRect
            x={x + pad}
            y={y + pad}
            width={w - pad * 2}
            height={h - pad * 2}
            r={8}
            color="rgba(255,0,135,0.55)"
          >
            <BlurMask blur={10} style="outer" />
          </RoundedRect>
          <RoundedRect x={x + pad} y={y + pad} width={w - pad * 2} height={h - pad * 2} r={8} color={C.pink} />
        </>
      ) : res === 'hit' ? (
        <>
          <RoundedRect
            x={x + pad}
            y={y + pad}
            width={w - pad * 2}
            height={h - pad * 2}
            r={8}
            color={goldHit ? 'rgba(255,201,58,0.75)' : 'rgba(0,247,255,0.6)'}
          >
            <BlurMask blur={goldHit ? 16 : 12} style="outer" />
          </RoundedRect>
          <RoundedRect
            x={x + pad}
            y={y + pad}
            width={w - pad * 2}
            height={h - pad * 2}
            r={8}
            color={goldHit ? C.gold : C.cyan}
          />
        </>
      ) : res === 'miss' ? (
        <RoundedRect
          x={x + pad}
          y={y + pad}
          width={w - pad * 2}
          height={h - pad * 2}
          r={8}
          color="rgba(255,59,59,0.18)"
          style="stroke"
          strokeWidth={1.5}
        />
      ) : null}
      {m.gold && m.past && !goldHit ? (
        <RoundedRect
          x={x + pad + 2}
          y={y + pad + 2}
          width={w - pad * 2 - 4}
          height={h - pad * 2 - 4}
          r={7}
          color="rgba(255,201,58,0.85)"
          style="stroke"
          strokeWidth={2}
        >
          <BlurMask blur={3} style="solid" />
        </RoundedRect>
      ) : null}
      {m.landed && m.past && !res ? (
        <RoundedRect
          x={x + pad}
          y={y + pad}
          width={w - pad * 2}
          height={h - pad * 2}
          r={8}
          color="rgba(0,247,255,0.7)"
          style="stroke"
          strokeWidth={1.5}
        />
      ) : null}
      {font ? (
        <Text x={x + w / 2 - tw / 2} y={y + h / 2 + (m.armed ? 1 : 6)} text={label} font={font} color={textColor} />
      ) : null}
      {m.armed && small ? (
        <Text
          x={x + w / 2 - small.measureText(`$${m.armed.stake} IN`).width / 2}
          y={y + h / 2 + 14}
          text={`$${m.armed.stake} IN`}
          font={small}
          color="rgba(255,255,255,0.85)"
        />
      ) : null}
    </Group>
  )
})

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315]

function EffectView({ e, w, h, font }: { e: Effect; w: number; h: number; font: SkFont | null }) {
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })
  }, [p])
  const cx = e.c * w + w / 2
  const cy = -(e.r + 1) * h + h / 2
  const gold = e.kind === 'gold'
  const hit = e.kind === 'hit' || gold
  const color = gold ? C.gold : hit ? C.cyan : C.loss
  const ring = useDerivedValue(() => 8 + p.value * w * (gold ? 1.5 : hit ? 0.9 : 0.5))
  const ring2 = useDerivedValue(() => 4 + p.value * w * 0.9)
  const fade = useDerivedValue(() => 1 - p.value)
  const textY = useDerivedValue(() => cy - h * 0.6 - p.value * h * 1.2)
  const textOpacity = useDerivedValue(() => (p.value < 0.7 ? 1 : (1 - p.value) / 0.3))
  const tw = font ? font.measureText(e.text).width : 0
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={ring} style="stroke" strokeWidth={hit ? 4 : 3} color={color} opacity={fade} />
      {hit ? (
        <Circle
          cx={cx}
          cy={cy}
          r={ring}
          color={gold ? 'rgba(255,201,58,0.22)' : 'rgba(0,247,255,0.18)'}
          opacity={fade}
        />
      ) : null}
      {gold ? <Circle cx={cx} cy={cy} r={ring2} style="stroke" strokeWidth={3} color={C.text} opacity={fade} /> : null}
      {SPARKS.map((a) => (
        <Spark
          key={a}
          angle={a}
          p={p}
          cx={cx}
          cy={cy}
          reach={gold ? w * 1.2 : hit ? w * 0.75 : w * 0.35}
          color={hit ? C.gold : C.loss}
        />
      ))}
      {gold
        ? SPARKS.map((a) => (
            <Spark key={`g${a}`} angle={a + 22.5} p={p} cx={cx} cy={cy} reach={w * 0.8} color={C.text} />
          ))
        : null}
      {font ? <Text x={cx - tw / 2} y={textY} text={e.text} font={font} color={color} opacity={textOpacity} /> : null}
    </Group>
  )
}

function Spark({
  angle,
  p,
  cx,
  cy,
  reach,
  color,
}: {
  angle: number
  p: SharedValue<number>
  cx: number
  cy: number
  reach: number
  color: string
}) {
  const rad = (angle * Math.PI) / 180
  const x = useDerivedValue(() => cx + Math.cos(rad) * reach * p.value)
  const y = useDerivedValue(() => cy + Math.sin(rad) * reach * 0.7 * p.value)
  const r = useDerivedValue(() => 4 * (1 - p.value) + 1)
  const o = useDerivedValue(() => 1 - p.value)
  return <Circle cx={x} cy={y} r={r} color={color} opacity={o} />
}

import Svg, { Circle, Path, Rect } from 'react-native-svg'

/** Line icons for the coming-soon games, drawn in the palette instead of emoji. */
export function SoonIcon({
  kind,
  size = 40,
  color,
}: {
  kind: 'Liftoff' | 'Fights' | 'Races'
  size?: number
  color: string
}) {
  const p = {
    stroke: color,
    strokeWidth: 2.2,
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {kind === 'Liftoff' ? (
        <>
          <Path d="M20 4c6 5 8 12 6 21h-12c-2-9 0-16 6-21z" {...p} />
          <Circle cx={20} cy={15} r={3} {...p} />
          <Path d="M14 22l-5 6 5 1M26 22l5 6-5 1M17 29l3 7 3-7" {...p} />
        </>
      ) : kind === 'Fights' ? (
        <>
          <Path d="M11 14c0-4 3-7 7-7h5c4 0 7 3 7 7v6c0 4-3 7-7 7h-8c-2 0-4-2-4-4z" {...p} />
          <Path d="M11 18h8M22 7v8" {...p} />
          <Rect x={13} y={27} width={14} height={6} rx={2} {...p} />
        </>
      ) : (
        <>
          <Path d="M10 36V5" {...p} />
          <Path d="M10 6h20l-4 6 4 6H10" {...p} />
          <Path d="M15 6v12M20 6v12M25 6v12" stroke={color} strokeWidth={1} opacity={0.5} />
        </>
      )}
    </Svg>
  )
}

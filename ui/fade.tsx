import { useId } from 'react'
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

/**
 * A vertical gradient over its parent, used to fade art into the page or darken it under text.
 * `stops` are [offset 0..1, colour, opacity].
 */
export function Fade({ stops, style }: { stops: [number, string, number][]; style?: StyleProp<ViewStyle> }) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([offset, color, opacity]) => (
            <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  )
}

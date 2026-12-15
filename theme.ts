/** Metis, "Miami night": near-black violet, cyan for the line and wins, hot pink for picks and live, ice white buttons. */
export const colors = {
  bg: '#0A0714',
  primary: '#E8FFFE',
  onPrimary: '#0A0714',
  sheet: '#14102A',
  soft: '#B8B4D6',
  panel: 'rgba(12,8,26,0.86)',
  card: '#130E24',
  plate: '#0E0A1E',
  line: 'rgba(255,255,255,0.10)',
  lineStrong: 'rgba(255,255,255,0.18)',
  text: '#E8FFFE',
  muted: '#9A96B8',
  faint: '#5E5A7A',
  cyan: '#00F7FF',
  cyanSoft: 'rgba(0,247,255,0.14)',
  pink: '#FF0087',
  pinkLight: '#FF7DB0',
  pinkSoft: 'rgba(255,0,135,0.14)',
  loss: '#FF3B3B',
  gold: '#FFC93A',
  onPink: '#FFFFFF',
  rock: '#221E38',
  rockTeal: '#16525C',
} as const

export const radius = { sm: 10, md: 14, lg: 18, pill: 999 } as const

/** Chakra Petch for headings and numbers, Inter for text. */
export const fonts = {
  display: 'ChakraPetch_700Bold',
  displayMed: 'ChakraPetch_600SemiBold',
  body: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
} as const

export const fontFiles = {
  ChakraPetch_700Bold: require('@expo-google-fonts/chakra-petch/700Bold/ChakraPetch_700Bold.ttf'),
  ChakraPetch_600SemiBold: require('@expo-google-fonts/chakra-petch/600SemiBold/ChakraPetch_600SemiBold.ttf'),
  Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
  Inter_800ExtraBold: require('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf'),
}

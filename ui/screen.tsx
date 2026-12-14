import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '../theme'

/** A dark, safe-area-aware screen. Scrolls by default. */
export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: ReactNode
  scroll?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const insets = useSafeAreaInsets()
  const padding = { paddingTop: insets.top + 12, paddingHorizontal: 20 }
  if (!scroll) return <View style={[styles.root, padding, style]}>{children}</View>
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[padding, { paddingBottom: 130 }, style]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } })

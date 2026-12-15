import { useFonts } from 'expo-font'
import * as ScreenOrientation from 'expo-screen-orientation'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import 'react-native-reanimated'

import { AppProviders } from '@/components/app-providers'
import { warmUp } from '@/features/sound/sound'
import { LevelUpOverlay } from '@/features/player/level-up-overlay'
import { colors, fontFiles } from '@/theme'

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fontFiles)
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {})
    warmUp()
  }, [])
  if (!fontsLoaded) return null
  return (
    <AppProviders>
      <StatusBar hidden />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
        <Stack.Screen
          name="connect"
          options={{
            headerShown: true,
            title: 'Wallet tools',
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
          }}
        />
      </Stack>
      <LevelUpOverlay />
    </AppProviders>
  )
}

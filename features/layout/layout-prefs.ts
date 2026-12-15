/** The app is portrait only: every screen, the Dig board included, is laid out for a phone held upright. */
import * as ScreenOrientation from 'expo-screen-orientation'
import { Platform } from 'react-native'

export function applyLayout() {
  if (Platform.OS === 'web') return
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {})
}

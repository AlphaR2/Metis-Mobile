import { Redirect } from 'expo-router'

/** Every launch starts on the splash, which then sends the player on. */
export default function Index() {
  return <Redirect href="/welcome" />
}

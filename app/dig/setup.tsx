import { Redirect } from 'expo-router'

import { useDigUi } from '@/features/dig/ui-store'

/** Old entry point (and the metis-arcade://dig/setup link): the play modal on the Dig world replaces it. */
export default function Setup() {
  useDigUi.getState().setWantPlay(true)
  return <Redirect href="/dig" />
}

import { router } from 'expo-router'

import { useDigUi } from './ui-store'

/** Go back to the Dig world and open the play modal there (every "play" button leads here). */
export function openPlay() {
  useDigUi.getState().setWantPlay(true)
  if (router.canDismiss()) router.dismissTo('/dig')
  else router.replace('/dig')
}

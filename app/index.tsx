import { Redirect } from 'expo-router'

import { usePlayer } from '@/features/player/store'

export default function Index() {
  const onboarded = usePlayer((p) => p.onboarded)
  const startDone = usePlayer((p) => p.startDone)
  return <Redirect href={(onboarded ? (startDone ? '/games' : '/start') : '/welcome') as never} />
}

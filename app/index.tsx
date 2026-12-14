import { Redirect } from 'expo-router'

import { usePlayer } from '@/features/player/store'

export default function Index() {
  const onboarded = usePlayer((p) => p.onboarded)
  return <Redirect href={(onboarded ? '/games' : '/welcome') as never} />
}

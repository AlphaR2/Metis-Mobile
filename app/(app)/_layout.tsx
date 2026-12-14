import { Slot, usePathname } from 'expo-router'

import { Cave, Page, TopBar } from '@/ui/kit'

const MAIN = ['/games', '/profile', '/vault', '/leaderboard', '/settings']

export default function AppLayout() {
  const path = usePathname()
  return (
    <Cave dim={0.84}>
      <Page>
        <TopBar back={!MAIN.includes(path)} />
        <Slot />
      </Page>
    </Cave>
  )
}

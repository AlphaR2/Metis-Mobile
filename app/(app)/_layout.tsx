import { Slot, usePathname } from 'expo-router'

import { WalletButton } from '@/features/app/wallet-sheet'
import { Cave, Page, TabBar, TopBar } from '@/ui/kit'

/** Screens that sit right under a tab: no back button. */
const MAIN = ['/markets', '/games']

export default function AppLayout() {
  const path = usePathname()
  return (
    <Cave>
      <Page>
        <TopBar back={!MAIN.includes(path)} right={<WalletButton />} />
        <Slot />
        <TabBar />
      </Page>
    </Cave>
  )
}

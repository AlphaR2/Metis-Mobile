import { Base64 } from 'js-base64'
import { useMemo, type PropsWithChildren } from 'react'

import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { dataMode } from '@/data/gateway'
import { SignerProvider, type Signer } from '@/data/signer'
import type { BuiltAction } from '@/data/types'

/** Builds the app's `Signer` from the connected Seeker Connect wallet. */
export function SeekerSignerProvider({ children }: PropsWithChildren) {
  const { account, connect, disconnect, signAndSendRaw, signMessages } = useSeekerWallet()
  const live = dataMode() === 'live'

  const signer = useMemo<Signer>(
    () => ({
      wallet: account?.address ?? '',
      label: account?.label ?? 'No wallet connected',
      simulated: !live,
      connected: !!account,
      async connect() {
        await connect()
      },
      disconnect,
      async sign(action: BuiltAction) {
        if (!account) throw new Error('Connect a wallet first.')
        if (live) return signAndSendRaw(Base64.toUint8Array(action.transaction))
        // Demo mode: the wallet signs a short message, so its real prompt appears but nothing is sent.
        const text = `Metis Arcade demo (no funds move)\n${action.label}\nref: ${action.ref}`
        const signed = await signMessages(new TextEncoder().encode(text))
        return Base64.fromUint8Array(signed)
      },
    }),
    [account, connect, disconnect, live, signAndSendRaw, signMessages],
  )

  return <SignerProvider signer={signer}>{children}</SignerProvider>
}

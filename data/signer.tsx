/**
 * Who signs. The app asks a `Signer` to sign a built action and gets a signature back. Two exist:
 *
 *  - `mockSigner`: a fixed test wallet with no prompt (tests, and a fallback).
 *  - the Seeker signer (`components/seeker-signer-provider.tsx`): the connected Seeker Connect wallet.
 *    Against a live backend it signs and sends the real transaction; against the mock backend it asks the
 *    wallet to sign a short message instead, so the real wallet prompt appears but no transaction is sent.
 */
import { createContext, useContext, type ReactNode } from 'react'

import type { BuiltAction } from './types'

export interface Signer {
  /** The wallet's public address. Empty until connected. */
  wallet: string
  /** Shown in the UI: "Test wallet" or the wallet's name. */
  label: string
  /** True when nothing real is signed or sent (mock signer). */
  simulated: boolean
  connected: boolean
  connect(): Promise<void>
  disconnect(): Promise<void>
  /** Sign (and for a live backend, send) the action. Returns the signature as text. */
  sign(action: BuiltAction): Promise<string>
}

export const MOCK_WALLET = 'MockTestWa11etAddressForDemoOnly1111111111111'

export const mockSigner: Signer = {
  wallet: MOCK_WALLET,
  label: 'Test wallet',
  simulated: true,
  connected: true,
  connect: async () => {},
  disconnect: async () => {},
  sign: async (action) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    return `mocksig-${action.ref}`
  },
}

export const SignerContext = createContext<Signer>(mockSigner)

/** Provide a signer. Without one, the mock signer is used. */
export function SignerProvider({ signer, children }: { signer?: Signer; children: ReactNode }) {
  return <SignerContext.Provider value={signer ?? mockSigner}>{children}</SignerContext.Provider>
}

export const useSigner = () => useContext(SignerContext)

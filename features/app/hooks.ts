import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useSeekerWallet } from '@/components/seeker-wallet-provider'

import { aggregator, director } from './api'
import { appConfigured } from './config'
import type { BuildResponse, Match } from './schemas'
import { checkBuild } from './tx-check'

export function useWalletAddress() {
  return useSeekerWallet().account?.address as string | undefined
}

export const useDirectorConfig = () =>
  useQuery({
    queryKey: ['director-config'],
    queryFn: director.config,
    enabled: appConfigured,
    staleTime: 60_000,
    retry: 1,
  })

export const useFixtures = () =>
  useQuery({
    queryKey: ['fixtures'],
    queryFn: director.fixtures,
    enabled: appConfigured,
    staleTime: 5 * 60_000,
    retry: 1,
  })

export const useFunds = (wallet?: string) =>
  useQuery({
    queryKey: ['funds', wallet],
    queryFn: () => director.funds(wallet!),
    enabled: appConfigured && !!wallet,
    refetchInterval: 8_000,
  })

export const useMatch = (id?: string) =>
  useQuery({
    queryKey: ['match', id],
    queryFn: () => director.match(id!),
    enabled: appConfigured && !!id,
    refetchInterval: (q) => {
      const s = q.state.data?.stage
      return s === 'settled' || s === 'cancelled' || s === 'failed' ? false : 3_000
    },
  })

export const useLive = (market?: string | null) =>
  useQuery({
    queryKey: ['live', market],
    queryFn: () => aggregator.live(market!),
    enabled: appConfigured && !!market,
    refetchInterval: 4_000,
    retry: 1,
  })

export const usePositions = (wallet?: string) =>
  useQuery({
    queryKey: ['positions', wallet],
    queryFn: () => aggregator.positions(wallet!),
    enabled: appConfigured && !!wallet,
    refetchInterval: 6_000,
  })

export function useFaucet(wallet?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => director.faucet(wallet!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['funds', wallet] }),
  })
}

export function useCreateMatch() {
  // the wallet is how the director limits matches per person (in judge mode), so a shared network is never a limit
  const wallet = useWalletAddress()
  return useMutation({
    mutationFn: (v: { mode: 'mock' | 'real'; fixture?: string }) => director.createMatch(v.mode, v.fixture, wallet),
  })
}

export function usePlay(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (outcome: 'home' | 'draw' | 'away') => director.play(id, outcome),
    onSuccess: (m: Match) => qc.setQueryData(['match', id], m),
  })
}

export type Action =
  | { kind: 'buy'; market: string; side: 'yes' | 'no'; amount: number; label: string }
  | { kind: 'sell'; ref: string; label: string }
  | { kind: 'claim'; ref: string; label: string }

/** Step one: ask the server to build it, then check it on the phone. Nothing is signed yet. */
export async function prepare(action: Action, wallet: string): Promise<{ build: BuildResponse; programs: string[] }> {
  const build =
    action.kind === 'buy'
      ? await aggregator.buildOrder({
          venue_market_id: action.market,
          side: action.side,
          amount_usdc: String(action.amount),
          wallet,
        })
      : action.kind === 'sell'
        ? await aggregator.buildSell({ venue_ref: action.ref, wallet })
        : await aggregator.buildClaim({ venue_ref: action.ref, wallet })
  const check = checkBuild(build, wallet, action.kind === 'buy' ? action.amount : undefined)
  if (!check.ok) throw new Error(check.reason)
  return { build, programs: check.programs }
}

/** Step two, after the person approves: the wallet signs and sends, then the aggregator is told. */
export function useSend(wallet?: string) {
  const w = useSeekerWallet()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (build: BuildResponse) => {
      if (build.expires_at * 1000 < Date.now() + 8_000) throw new Error('This price expired. Go back and try again.')
      const bytes = Uint8Array.from(atob(build.transaction), (c) => c.charCodeAt(0))
      const signature = await w.signAndSendRaw(bytes)
      // The aggregator registers the transaction; it may need a moment to see it, so ask a few times.
      let status: string = 'submitted'
      let message: string | null = null
      for (let i = 0; i < 6; i++) {
        try {
          const out = await aggregator.confirm({ venue_ref: build.venue_ref, signature })
          status = out.status
          message = out.message ?? null
          if (status === 'confirmed' || status === 'failed' || status === 'expired') break
        } catch {
          /* not seen yet */
        }
        await new Promise((r) => setTimeout(r, 2_000))
      }
      return { signature, status, message }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['positions', wallet] })
      qc.invalidateQueries({ queryKey: ['funds', wallet] })
    },
  })
}

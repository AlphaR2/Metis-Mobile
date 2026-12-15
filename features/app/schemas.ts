/**
 * What comes back from the aggregator and the director, checked before it is used. Anything that can move money
 * (a built transaction, its cost, its expiry) is parsed strictly; display data is read leniently.
 */
import { z } from 'zod'

const dec = z.string().regex(/^\d+(\.\d+)?$/)
const sdec = z.string().regex(/^-?\d+(\.\d+)?$/)
export const address = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
const sig = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)

export const buildResponse = z.object({
  venue_id: z.string().min(1).max(64),
  kind: z.string(),
  transaction: z.string().min(1).max(1_700),
  venue_ref: z.string().min(1).max(256),
  expires_at: z.number().int(),
  expires_in_secs: z.number().int().min(0),
  required_signers: z.array(address).min(1).max(4),
  cost: z.object({
    total_usdc: dec,
    lines: z.array(z.object({ label: z.string(), amount_usdc: dec, note: z.string().nullish() })),
  }),
  preview: z
    .object({
      contracts: z.string().nullish(),
      avg_price_usdc: dec.nullish(),
      payout_if_win_usdc: dec.nullish(),
    })
    .nullish(),
})
export type BuildResponse = z.infer<typeof buildResponse>

export const confirmOutcome = z.object({
  venue_ref: z.string(),
  status: z.enum(['built', 'submitted', 'confirmed', 'partially_filled', 'failed', 'expired']),
  message: z.string().nullish(),
})
export type ConfirmOutcome = z.infer<typeof confirmOutcome>

export const position = z.object({
  venue_id: z.string(),
  venue_market_id: z.string(),
  venue_position_id: z.string().nullish(),
  side: z.string(),
  contracts: dec,
  cost_usdc: dec.nullish(),
  value_usdc: dec.nullish(),
  value_is_estimate: z.boolean().optional(),
  pnl_usdc: sdec.nullish(),
  payout_usdc: dec.nullish(),
  state: z.enum(['open', 'claimable', 'claimed', 'lost', 'cancelled']),
  claim_ref: z.string().nullish(),
  title: z.string().nullish(),
  event_title: z.string().nullish(),
})
export type Position = z.infer<typeof position>

export const positionsResponse = z.object({
  wallet: z.string(),
  positions: z.array(position),
  venues_failed: z.array(z.object({ venue_id: z.string() })).default([]),
})

export const inplay = z.object({
  yes_price: dec,
  no_price: dec,
  end_ts: z.number().int(),
  trading: z.boolean(),
  resolved: z.boolean(),
  winning_side: z.enum(['yes', 'no']).nullish(),
})
export type Inplay = z.infer<typeof inplay>

export const liveMarket = z.object({
  phase: z.string(),
  title: z.string().nullish(),
  yes_price: z.string().nullish(),
  no_price: z.string().nullish(),
  extra: z.object({ inplay: inplay.optional() }).nullish(),
})
export type LiveMarket = z.infer<typeof liveMarket>

export const abilities = z.object({
  execution_enabled: z.boolean(),
  venues: z.array(z.object({ venue_id: z.string(), can_execute: z.boolean() })),
})

// The demo director
export const directorConfig = z.object({
  network: z.string(),
  mint: z.string(),
  symbol: z.string(),
  faucet: z.object({ sol: z.number(), usdc: z.number(), open: z.boolean() }),
  modes: z.object({ mock: z.boolean(), real: z.boolean() }),
})
export type DirectorConfig = z.infer<typeof directorConfig>

export const fixtures = z.object({
  mock: z.array(z.object({ id: z.union([z.string(), z.number()]), home: z.string(), away: z.string() }).passthrough()),
  real: z.array(
    z.object({
      id: z.string(),
      home: z.string(),
      away: z.string(),
      competition: z.string().optional(),
      date: z.string().optional(),
      homeCrest: z.string().optional(),
      awayCrest: z.string().optional(),
    }),
  ),
})
export type Fixtures = z.infer<typeof fixtures>

export const matchStage = z.enum([
  'creating',
  'matching',
  'live',
  'result',
  'settling',
  'settled',
  'cancelled',
  'failed',
])
export type MatchStage = z.infer<typeof matchStage>

export const match = z.object({
  id: z.string(),
  mode: z.enum(['mock', 'real']),
  home: z.string(),
  away: z.string(),
  homeCrest: z.string().nullish(),
  awayCrest: z.string().nullish(),
  market: z.string().nullish(),
  kickoff: z.number(),
  liveEndsAt: z.number(),
  stage: matchStage,
  now: z.number(),
  // null until the match is played, then { at, home, away, auto } (the director's own record of the score)
  played: z
    .object({ at: z.number(), home: z.number(), away: z.number(), auto: z.boolean() })
    .partial()
    .nullish(),
  error: z.string().nullish(),
  canPlay: z.boolean(),
  resultAt: z.number().nullish(),
  crowd: z
    .array(z.object({ agent: z.string(), side: z.union([z.string(), z.number()]), usdc: z.number() }))
    .default([]),
  resultSource: z.string().optional(),
})
export type Match = z.infer<typeof match>

export const funds = z.object({ sol: z.number(), usdc: z.number() })
export const faucetResult = z.object({ signature: z.string(), sol: z.number(), usdc: z.number() })

export { sig as signatureText }

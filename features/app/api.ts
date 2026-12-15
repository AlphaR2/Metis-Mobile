import type { z } from 'zod'

import { API_URL, DIRECTOR_URL } from './config'
import {
  abilities,
  buildResponse,
  confirmOutcome,
  directorConfig,
  faucetResult,
  fixtures,
  funds,
  liveMarket,
  match,
  positionsResponse,
} from './schemas'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}

async function call<T>(base: string, path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  if (!base) throw new ApiError('The app is not configured for this build.')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 20_000)
  try {
    const res = await fetch(base + path, {
      ...init,
      signal: ctl.signal,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    })
    const text = await res.text()
    let json: unknown = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      /* not json */
    }
    if (!res.ok) {
      const said =
        json &&
        typeof json === 'object' &&
        'message' in json &&
        typeof (json as { message: unknown }).message === 'string'
          ? (json as { message: string }).message
          : json && typeof json === 'object' && 'error' in json
            ? String((json as { error: unknown }).error)
            : `Something went wrong (${res.status}).`
      throw new ApiError(said.slice(0, 200), res.status)
    }
    const parsed = schema.safeParse(json)
    if (!parsed.success) throw new ApiError('The server sent something we could not read.', res.status)
    return parsed.data
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError(
      e instanceof Error && e.name === 'AbortError' ? 'The server took too long.' : 'No connection to the server.',
    )
  } finally {
    clearTimeout(timer)
  }
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

export const director = {
  config: () => call(DIRECTOR_URL, '/v1/config', directorConfig),
  fixtures: () => call(DIRECTOR_URL, '/v1/fixtures', fixtures),
  funds: (wallet: string) => call(DIRECTOR_URL, `/v1/wallet/${wallet}`, funds),
  faucet: (wallet: string) => call(DIRECTOR_URL, '/v1/faucet', faucetResult, post({ wallet })),
  createMatch: (mode: 'mock' | 'real', fixture?: string, wallet?: string) =>
    call(DIRECTOR_URL, '/v1/matches', match, post({ mode, fixture, wallet })),
  match: (id: string) => call(DIRECTOR_URL, `/v1/matches/${encodeURIComponent(id)}`, match),
  play: (id: string, outcome: 'home' | 'draw' | 'away') =>
    call(DIRECTOR_URL, `/v1/matches/${encodeURIComponent(id)}/play`, match, post({ outcome })),
}

export const aggregator = {
  abilities: () => call(API_URL, '/execution/abilities', abilities),
  live: (market: string) => call(API_URL, `/v1/markets/metis/${encodeURIComponent(market)}/live`, liveMarket),
  positions: (wallet: string) => call(API_URL, `/v1/positions?wallet=${encodeURIComponent(wallet)}`, positionsResponse),
  buildOrder: (b: { venue_market_id: string; side: 'yes' | 'no'; amount_usdc: string; wallet: string }) =>
    call(API_URL, '/execution/orders', buildResponse, post({ venue_id: 'metis', ...b })),
  buildSell: (b: { venue_ref: string; wallet: string }) =>
    call(API_URL, '/execution/sells', buildResponse, post({ venue_id: 'metis', ...b })),
  buildClaim: (b: { venue_ref: string; wallet: string }) =>
    call(API_URL, '/execution/claims', buildResponse, post({ venue_id: 'metis', kind: 'claim_winnings', ...b })),
  confirm: (b: { venue_ref: string; signature: string }) =>
    call(API_URL, '/execution/confirm', confirmOutcome, post({ venue_id: 'metis', ...b })),
}

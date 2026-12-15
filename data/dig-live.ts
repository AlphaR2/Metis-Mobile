/**
 * The Dig server (metis-engine/tools/dig-server): live prices (the CoinGecko proxy) and real-money sessions.
 *
 * `EXPO_PUBLIC_DIG_URL` points at it (for example https://<worker>.up.railway.app, or http://localhost:8191 in
 * dev). Without it the app runs on the simulated feed, and real sessions run against an on-phone demo of the
 * server (dig-mock.ts) with pretend money, so the whole flow can be tried offline.
 *
 * Money in the API is micro-eUSDC (integers); this file converts to dollars for the screens.
 */
import { DELAY } from '@/features/dig/board-types'
import { tierFor } from '@/features/player/progression'

import {
  LOCK_SECS,
  MINES,
  cellMultiplier,
  colStart,
  type Charge,
  type Grid,
  type Mine,
  type Risk,
  type SettleEvent,
} from './dig-engine'
import { mockDigApi } from './dig-mock'
import type { PriceFeed } from './feed'

const MICRO = 1_000_000

export function digUrl(): string {
  return (process.env.EXPO_PUBLIC_DIG_URL ?? '').replace(/\/+$/, '')
}

/** True when a real Dig server is configured; false means the on-phone demo. */
export const digEnabled = () => digUrl() !== ''

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${digUrl()}/dig/v1${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(json.error ?? `Dig server error ${res.status}`)
  return json
}

export interface DigConfig {
  net: string
  programId: string
  mint: string
  sponsor: string
  houseReady: boolean
  paused: boolean | null
  minDeposit: number | null
  maxDeposit: number | null
  maxWinMultiple: number | null
  durations: number[]
  /** On the server's (market) clock: how far ahead a column must start to be planted. */
  lockSecs: number
  /** How far the server's market clock runs behind real time (the price feed's lateness). */
  lagSecs?: number
  /** Local test chain only: the server can make and sign with a throwaway player wallet. */
  devWallet?: boolean
  priceSource: 'coingecko' | 'simulated'
  attribution: string | null
  mines: (Mine & { price: number | null })[]
  faucet: boolean
  serverNow: number
}

interface ServerCharge {
  id: string
  col: number
  row: number
  stake: number
  multiplier: number
  state: 'armed' | 'hit' | 'miss' | 'void'
  payout?: number
  missBy?: number
  avg?: number
  gold?: boolean
}

export interface SessionView {
  id: string
  wallet: string
  mine: string
  coin: string
  status: 'pending' | 'live' | 'settling' | 'settled' | 'expired'
  ending: boolean
  durationSecs: number
  deposit: number
  maxPayout: number
  balance: number
  openedAt: number | null
  endsAt: number | null
  grid: Grid | null
  landed: Record<string, number>
  charges: ServerCharge[]
  openSig: string | null
  settleSig: string | null
  payout: number | null
  error: string | null
  serverNow: number
  lockSecs?: number
  risk?: Risk
  goldMode?: boolean
  /** Gold vein: each settled column's gold row; the seed's hash from the start, the seed once settled. */
  gold?: Record<string, number>
  seedHash?: string | null
  seed?: string | null
}

export interface SessionOptions {
  risk: Risk
  gold: boolean
  /** How the player shows on the leaderboard (their own choice, from their profile). */
  name?: string
  handle?: string
  face?: string
}

export interface LeaderRow {
  wallet: string
  name: string
  handle: string
  face: string
  pnl: number
  rounds: number
}

/** This week's Dig results from the server's settled sessions; none in the on-phone demo. */
export async function fetchLeaderboard(): Promise<LeaderRow[]> {
  if (!digEnabled()) return []
  return (await call<{ rows: LeaderRow[] }>('/leaderboard')).rows ?? []
}

const serverApi = {
  config: () => call<DigConfig>('/config'),
  prices: (coin: string, since: number) =>
    call<{ serverNow: number; simulated: boolean; samples: { t: number; p: number }[] }>(
      `/prices?coin=${encodeURIComponent(coin)}&since=${since}`,
    ),
  wallet: (address: string) => call<{ sol: number; usdc: number }>(`/wallet/${address}`),
  faucet: (wallet: string) => call<{ signature: string; sol: number; usdc: number }>('/faucet', { wallet }),
  create: (wallet: string, mine: string, durationSecs: number, deposit: number, opts: SessionOptions) =>
    call<{ id: string; token: string; tx: string; session: SessionView }>('/sessions', {
      wallet,
      mine,
      durationSecs,
      deposit,
      ...opts,
    }),
  submit: (id: string, token: string, tx: string) => call<SessionView>(`/sessions/${id}/submit`, { token, tx }),
  session: (id: string, token: string) => call<SessionView>(`/sessions/${id}?token=${token}`),
  plant: (id: string, token: string, col: number, row: number, stake: number) =>
    call<{ charge: ServerCharge; session: SessionView }>(`/sessions/${id}/plant`, { token, col, row, stake }),
  end: (id: string, token: string) => call<SessionView>(`/sessions/${id}/end`, { token }),
  /** Local test chain only (the server refuses otherwise). */
  devWallet: () => call<{ address: string }>('/dev/wallet', {}),
  devSign: (address: string, tx: string) => call<{ tx: string }>('/dev/sign', { address, tx }),
}

export const digApi: typeof serverApi = digEnabled() ? serverApi : mockDigApi

// ── prices for practice: the server's feed, so practice also runs on CoinGecko ─────────────────────────────

/** A PriceFeed that follows the Dig server's prices for every mine's coin. */
export class ServerFeed implements PriceFeed {
  simulated = true
  private prices = new Map<string, number>()
  private listeners = new Set<(coinId: string, price: number, tMs: number) => void>()
  private timer: ReturnType<typeof setInterval> | null = null
  private busy = false

  constructor() {
    void this.refresh()
    this.timer = setInterval(() => this.refresh(), 1000)
  }

  private async refresh() {
    if (this.busy) return
    this.busy = true
    try {
      const c = await digApi.config()
      this.simulated = c.priceSource === 'simulated'
      for (const m of c.mines) {
        if (m.price == null) continue
        this.prices.set(m.coinId, m.price)
        for (const l of this.listeners) l(m.coinId, m.price, Date.now())
      }
    } catch {
      // keep the last prices; the next refresh tries again
    } finally {
      this.busy = false
    }
  }

  price(coinId: string): number {
    return this.prices.get(coinId) ?? 0
  }

  tick(): void {}

  subscribe(listener: (coinId: string, price: number, tMs: number) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
  }
}

// ── a real session, in the shape the board and the play screen use ────────────────────────────────────────

/**
 * Mirrors one server session. The server prices and settles everything; this keeps a copy on the phone's clock
 * (server times shifted by the measured offset) so the board can draw it, and releases each result when the
 * drawn head reaches its column.
 */
export class LiveDig {
  readonly mine: Mine
  grid: Grid
  samples: { t: number; p: number }[] = []
  charges: Charge[] = []
  landed: Record<number, number> = {}
  gold: Record<number, number> = {}
  goldMode: boolean
  risk: Risk
  lastSampleAt = 0
  balance: number
  deposit: number
  maxPayout: number
  endsAt: number
  status: SessionView['status']
  ending = false
  payout: number | null = null
  settleSig: string | null = null
  openSig: string | null = null
  error: string | null = null
  /** Board clock to the first plantable column: the server's lock, plus the board's own delay and a margin. */
  readonly lockSecs: number
  private onError: (message: string) => void = () => {}

  /** Server clock minus this phone's clock, re-measured on every reply. */
  private offset: number
  private serverT0: number
  private serverEndsAt: number
  private lastServerT = 0
  private reported = new Set<string>()
  private pending = new Map<string, Charge>()
  private timer: ReturnType<typeof setInterval> | null = null
  private busy = false

  constructor(
    readonly id: string,
    private readonly token: string,
    first: SessionView,
  ) {
    this.mine = MINES.find((m) => m.id === first.mine) ?? MINES[0]
    this.goldMode = !!first.goldMode
    this.risk = first.risk ?? 'normal'
    this.lockSecs = (first.lockSecs ?? LOCK_SECS) + DELAY + 0.4
    this.offset = first.serverNow - Date.now() / 1000
    this.serverT0 = first.grid!.t0
    this.serverEndsAt = first.endsAt ?? 0
    this.grid = { ...first.grid!, t0: first.grid!.t0 - this.offset }
    this.balance = first.balance / MICRO
    this.deposit = first.deposit / MICRO
    this.maxPayout = first.maxPayout / MICRO
    this.endsAt = (first.endsAt ?? 0) - this.offset
    this.status = first.status
    this.lastServerT = (first.openedAt ?? first.serverNow) - 30
    this.apply(first)
  }

  setOnError(fn: (message: string) => void) {
    this.onError = fn
  }

  start() {
    this.timer = setInterval(() => this.poll(), 500)
    void this.poll()
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
  }

  /** The balance the player should see: winnings count once their reaction has played on the board. */
  get shownBalance(): number {
    let hidden = 0
    for (const c of this.charges as (Charge & { serverState?: string })[])
      if (c.serverState === 'hit' && !this.reported.has(c.id)) hidden += c.payout ?? 0
    return this.balance - hidden
  }

  get price(): number {
    return this.samples.length ? this.samples[this.samples.length - 1].p : this.grid.anchor
  }

  private async poll() {
    if (this.busy) return
    this.busy = true
    try {
      const [view, prices] = await Promise.all([
        digApi.session(this.id, this.token),
        digApi.prices(this.mine.coinId, this.lastServerT),
      ])
      this.measureClock(view.serverNow)
      for (const s of prices.samples) {
        this.samples.push({ t: s.t - this.offset, p: s.p })
        this.lastServerT = Math.max(this.lastServerT, s.t)
      }
      if (this.samples.length > 900) this.samples.splice(0, this.samples.length - 900)
      if (prices.samples.length) this.lastSampleAt = Date.now() / 1000
      this.apply(view)
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e)
    } finally {
      this.busy = false
    }
  }

  /** Keep the board on the server's timeline: shift everything if the measured offset moved by more than 0.3 s. */
  private measureClock(serverNow: number) {
    const next = serverNow - Date.now() / 1000
    if (Math.abs(next - this.offset) < 0.3) return
    const shift = this.offset - next
    for (const s of this.samples) s.t += shift
    this.offset = next
    this.grid = { ...this.grid, t0: this.serverT0 - next }
    this.endsAt = this.serverEndsAt - next
  }

  private apply(v: SessionView) {
    this.status = v.status
    this.ending = v.ending
    this.balance = v.balance / MICRO
    this.payout = v.payout == null ? null : v.payout / MICRO
    this.settleSig = v.settleSig
    this.openSig = v.openSig
    for (const [k, row] of Object.entries(v.landed)) this.landed[Number(k)] = row
    for (const [k, row] of Object.entries(v.gold ?? {})) this.gold[Number(k)] = row
    const fromServer: Charge[] = v.charges
      .filter((c) => c.state !== 'void')
      .map((c) => {
        const known = this.charges.find((x) => x.id === c.id)
        // Results are released by tick() when the head reaches the column; until then show the charge as armed.
        const released = this.reported.has(c.id)
        return {
          id: c.id,
          col: c.col,
          row: c.row,
          stake: c.stake / MICRO,
          multiplier: c.multiplier,
          real: true,
          state: released ? (c.state as Charge['state']) : 'armed',
          payout: c.payout == null ? undefined : c.payout / MICRO,
          missBy: c.missBy,
          settledAvg: c.avg,
          tier: c.state === 'hit' ? tierFor(c.multiplier) : known?.tier,
          gold: released ? c.gold : undefined,
          serverGold: c.gold,
          serverState: c.state,
        } as Charge & { serverState: string }
      })
    this.charges = [...fromServer, ...this.pending.values()]
  }

  /** Results whose column the drawn head has reached. */
  tick(_nowSecs: number, settleAt: number): SettleEvent[] {
    const out: SettleEvent[] = []
    for (const c of this.charges as (Charge & { serverState?: string })[]) {
      if (this.reported.has(c.id) || !c.serverState || c.serverState === 'armed') continue
      const at = colStart(this.grid, c.col)
      if (at > settleAt) continue
      this.reported.add(c.id)
      c.state = c.serverState as Charge['state']
      c.gold = (c as Charge & { serverGold?: boolean }).serverGold
      if (c.state === 'hit') c.tier = tierFor(c.multiplier)
      // A result from well before now (the screen was reopened) is shown, but not played again.
      if (at >= settleAt - 3) out.push({ charge: c, hit: c.state === 'hit' })
    }
    return out
  }

  /** `td` is the board's (delayed) clock; the server checks against real time, so allow for the delay. */
  canPlant(td: number, col: number): boolean {
    const start = colStart(this.grid, col)
    return this.status === 'live' && !this.ending && start - td >= this.lockSecs && start < this.endsAt
  }

  multiplier(td: number, col: number, row: number): number {
    return cellMultiplier(this.mine, this.grid, this.price, td + DELAY, col, row)
  }

  /** Shows the charge at once, then swaps in the server's (with its locked multiplier), or removes it. */
  plant(td: number, col: number, row: number, stake: number): Charge | null {
    if (!this.canPlant(td, col)) return null
    if (this.charges.some((c) => c.col === col && c.row === row && c.state === 'armed')) return null
    if (stake > this.balance) return null
    const tmp: Charge = {
      id: `p${col}:${row}:${Date.now()}`,
      col,
      row,
      stake,
      multiplier: this.multiplier(td, col, row),
      real: true,
      state: 'armed',
    }
    this.pending.set(tmp.id, tmp)
    this.charges = [...this.charges, tmp]
    this.balance -= stake
    digApi
      .plant(this.id, this.token, col, row, stake)
      .then(({ session }) => {
        this.pending.delete(tmp.id)
        this.apply(session)
      })
      .catch((e: unknown) => {
        this.pending.delete(tmp.id)
        this.charges = this.charges.filter((c) => c.id !== tmp.id)
        this.balance += stake
        this.onError(e instanceof Error ? e.message : String(e))
      })
    return tmp
  }

  async end() {
    this.ending = true
    try {
      this.apply(await digApi.end(this.id, this.token))
    } catch (e) {
      this.onError(e instanceof Error ? e.message : String(e))
    }
  }
}

/**
 * The Dig game rules, as pure code the mock runs and the backend must match.
 *
 *  - Time is cut into columns of `colSecs` seconds. Price is cut into rows ("bands") of `bandPct` of the anchor price.
 *  - You plant a charge on (column, row) before the column starts. At the end of the column, the average price
 *    over it (time-averaged, so one spike cannot decide it) falls in some row. If it is yours, you win.
 *  - Payout = 0.95 / probability, where probability comes from a normal model around the current price.
 */
import type { PriceFeed } from './feed'
import { tierFor, type Tier } from '@/features/player/progression'

export interface Mine {
  id: string
  name: string
  coinId: string
  symbol: string
  /** Seconds per column. Set from what the price feed can deliver. */
  colSecs: number
  /** Row height as a fraction of the anchor price. */
  bandPct: number
  /** Volatility per sqrt-second, used to price the cells. */
  sigma: number
  blurb: string
}

export const MINES: Mine[] = [
  {
    id: 'sol',
    name: 'Sol Deeps',
    coinId: 'solana',
    symbol: 'SOL',
    colSecs: 6,
    bandPct: 0.003,
    sigma: 0.00045,
    blurb: 'Steady rock, steady finds.',
  },
  {
    id: 'jup',
    name: 'Jup Gallery',
    coinId: 'jupiter-exchange-solana',
    symbol: 'JUP',
    colSecs: 6,
    bandPct: 0.0016,
    sigma: 0.0006,
    blurb: 'A little wobblier.',
  },
  {
    id: 'bonk',
    name: 'Bonk Hollow',
    coinId: 'bonk',
    symbol: 'BONK',
    colSecs: 6,
    bandPct: 0.0022,
    sigma: 0.0008,
    blurb: 'Loud and jumpy.',
  },
  {
    id: 'wif',
    name: 'WIF Caverns',
    coinId: 'dogwifcoin',
    symbol: 'WIF',
    colSecs: 6,
    bandPct: 0.0024,
    sigma: 0.0009,
    blurb: 'Big swings, big finds.',
  },
]

export const HOUSE_EDGE = 0.05
export const MAX_MULTIPLIER = 99
export const LOCK_SECS = 2

/** Standard normal CDF (Abramowitz-Stegun approximation). */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp((-x * x) / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return x > 0 ? 1 - p : p
}

export interface Grid {
  anchor: number
  band: number
  colSecs: number
  t0: number
}

export function makeGrid(mine: Mine, price: number, nowSecs: number): Grid {
  return {
    anchor: price,
    band: price * mine.bandPct,
    colSecs: mine.colSecs,
    t0: Math.floor(nowSecs / mine.colSecs) * mine.colSecs,
  }
}

export const colStart = (g: Grid, col: number) => g.t0 + col * g.colSecs
export const colOf = (g: Grid, tSecs: number) => Math.floor((tSecs - g.t0) / g.colSecs)
/** Row 0 is the band containing the anchor price; positive rows are higher prices. */
export const rowOf = (g: Grid, price: number) => Math.floor((price - g.anchor) / g.band)
export const rowLow = (g: Grid, row: number) => g.anchor + row * g.band

/** Chance the column's average price lands in `row`, seen from `price` at `nowSecs`. */
export function cellProbability(mine: Mine, g: Grid, price: number, nowSecs: number, col: number, row: number): number {
  const mid = colStart(g, col) + g.colSecs / 2
  const h = Math.max(mid - nowSecs, 1)
  const sd = Math.max(mine.sigma * price * Math.sqrt(h) * 0.85, g.band * 0.05)
  const lo = rowLow(g, row)
  const p = normCdf((lo + g.band - price) / sd) - normCdf((lo - price) / sd)
  return Math.min(Math.max(p, 0.003), 0.98)
}

export function cellMultiplier(mine: Mine, g: Grid, price: number, nowSecs: number, col: number, row: number): number {
  const m = (1 - HOUSE_EDGE) / cellProbability(mine, g, price, nowSecs, col, row)
  return Math.min(Math.max(m, 1.02), MAX_MULTIPLIER)
}

export type ChargeState = 'armed' | 'hit' | 'miss'

export interface Charge {
  id: string
  col: number
  row: number
  stake: number
  multiplier: number
  real: boolean
  state: ChargeState
  /** Average price that settled it. */
  settledAvg?: number
  payout?: number
  tier?: Tier
  /** Rows between the settled average and the charge, for "near miss". */
  missBy?: number
}

export interface SettleEvent {
  charge: Charge
  hit: boolean
}

/** One dig session on one mine. */
export class DigSession {
  readonly grid: Grid
  charges: Charge[] = []
  /** (tSecs, price) samples for the rail. */
  samples: { t: number; p: number }[] = []
  private seq = 0
  private lastSettledCol = -1

  constructor(
    readonly mine: Mine,
    private feed: PriceFeed,
    nowSecs: number,
  ) {
    this.grid = makeGrid(mine, feed.price(mine.coinId), nowSecs)
    this.lastSettledCol = colOf(this.grid, nowSecs) - 1
    this.samples.push({ t: nowSecs, p: feed.price(mine.coinId) })
  }

  get price(): number {
    return this.feed.price(this.mine.coinId)
  }

  /** Call every second or so. Returns charges that settled. */
  tick(nowSecs: number): SettleEvent[] {
    this.feed.tick(nowSecs * 1000)
    this.samples.push({ t: nowSecs, p: this.price })
    if (this.samples.length > 600) this.samples.shift()
    const events: SettleEvent[] = []
    const curCol = colOf(this.grid, nowSecs)
    while (this.lastSettledCol + 1 < curCol) {
      this.lastSettledCol += 1
      events.push(...this.settleColumn(this.lastSettledCol))
    }
    return events
  }

  private settleColumn(col: number): SettleEvent[] {
    const a = colStart(this.grid, col)
    const b = a + this.grid.colSecs
    const inCol = this.samples.filter((s) => s.t >= a && s.t < b)
    const avg = inCol.length ? inCol.reduce((x, s) => x + s.p, 0) / inCol.length : this.price
    const winRow = rowOf(this.grid, avg)
    const out: SettleEvent[] = []
    for (const c of this.charges) {
      if (c.col !== col || c.state !== 'armed') continue
      c.settledAvg = avg
      c.missBy = Math.abs(winRow - c.row)
      if (winRow === c.row) {
        c.state = 'hit'
        c.payout = c.stake * c.multiplier
        c.tier = tierFor(c.multiplier)
      } else c.state = 'miss'
      out.push({ charge: c, hit: c.state === 'hit' })
    }
    return out
  }

  multiplier(nowSecs: number, col: number, row: number): number {
    return cellMultiplier(this.mine, this.grid, this.price, nowSecs, col, row)
  }

  canPlant(nowSecs: number, col: number): boolean {
    return colStart(this.grid, col) - nowSecs >= LOCK_SECS
  }

  /** Plant a charge. The locked multiplier is the one shown at the moment of planting. */
  plant(nowSecs: number, col: number, row: number, stake: number, real: boolean): Charge | null {
    if (!this.canPlant(nowSecs, col)) return null
    if (this.charges.some((c) => c.col === col && c.row === row && c.state === 'armed')) return null
    const c: Charge = {
      id: `c${++this.seq}`,
      col,
      row,
      stake,
      multiplier: this.multiplier(nowSecs, col, row),
      real,
      state: 'armed',
    }
    this.charges.push(c)
    return c
  }
}

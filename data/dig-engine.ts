/**
 * The Dig game rules, as pure code the mock runs and the backend must match.
 *
 *  - Time is cut into columns of `colSecs` seconds. Price is cut into rows ("bands") of `bandPct` of the anchor price.
 *  - You plant a charge on (column, row) before the column starts. The moment the cart reaches the column
 *    (its start edge), the price (averaged over the last ~2 s so one spike cannot decide it) falls in some row.
 *    If it is yours, you win. The result is instant: you see it as the cart rolls in.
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
  /** Chance a column passes with no new trade (thinly traded coins); the current row is never priced below it. */
  stay?: number
  blurb: string
}

// Tuned from CoinGecko's on-chain trade stream after smoothing (Dec 15 2026, quiet hours, x1.5 headroom); the Dig server (tools/dig-server/rules.cjs) has the
// same numbers. sigma is the typical move per sqrt-second; a row is about one standard deviation of the move to
// the nearest plantable column. SOL and BTC trade nearly every second; BONK and PUMP less, so longer columns.
export const MINES: Mine[] = [
  {
    id: 'sol',
    name: 'Sol Deeps',
    coinId: 'solana',
    symbol: 'SOL',
    colSecs: 6,
    bandPct: 0.00026,
    sigma: 0.00007,
    stay: 0.6,
    blurb: 'Steady rock, steady finds.',
  },
  {
    id: 'btc',
    name: 'Bitcoin Bedrock',
    coinId: 'bitcoin',
    symbol: 'BTC',
    colSecs: 6,
    bandPct: 0.0006,
    sigma: 0.00015,
    stay: 0.75,
    blurb: 'Heavy rock, bigger swings.',
  },
  {
    id: 'bonk',
    name: 'Bonk Hollow',
    coinId: 'bonk',
    symbol: 'BONK',
    colSecs: 15,
    bandPct: 0.00007,
    sigma: 0.000012,
    stay: 0.96,
    blurb: 'Quiet for a while, then loud.',
  },
  {
    id: 'pump',
    name: 'Pump Shaft',
    coinId: 'pump-fun',
    symbol: 'PUMP',
    colSecs: 20,
    bandPct: 0.00026,
    sigma: 0.00004,
    stay: 0.93,
    blurb: 'Slow seams, sudden veins.',
  },
]

export const HOUSE_EDGE = 0.05
export const MAX_MULTIPLIER = 10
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
  /** Payout scale for every cell (Gold vein pays for its gold cells this way). Absent means 1. */
  pay?: number
}

/** Risk level: row height as a multiple of the mine's. Thin rows are harder to hit and pay more. */
export type Risk = 'safe' | 'normal' | 'wild'
export const RISKS: Record<Risk, { label: string; band: number; blurb: string }> = {
  safe: { label: 'Safe', band: 1.6, blurb: 'Thick rows, smaller wins.' },
  normal: { label: 'Normal', band: 1, blurb: 'The standard dig.' },
  wild: { label: 'Wild', band: 0.55, blurb: 'Thin rows, big payouts.' },
}

/**
 * Gold vein: when a column settles, one of the 2 * GOLD_SPAN + 1 rows around where it landed is gold, chosen by a
 * seed fixed before play (the server commits to its hash). A hit on the gold cell pays GOLD_BOOST times. Every
 * multiplier is scaled by GOLD_PAY so the expected payout, and the house edge, stay the same as without it.
 */
export const GOLD_SPAN = 3
export const GOLD_BOOST = 2
export const GOLD_PAY = (2 * GOLD_SPAN + 1) / (2 * GOLD_SPAN + GOLD_BOOST)

export interface GridOptions {
  risk?: Risk
  gold?: boolean
}

export function makeGrid(mine: Mine, price: number, nowSecs: number, opts: GridOptions = {}): Grid {
  const g: Grid = {
    anchor: price,
    band: price * mine.bandPct * RISKS[opts.risk ?? 'normal'].band,
    colSecs: mine.colSecs,
    t0: Math.floor(nowSecs / mine.colSecs) * mine.colSecs,
  }
  if (opts.gold) g.pay = GOLD_PAY
  return g
}

/** The gold row of a column: the landed row plus an offset in [-GOLD_SPAN, GOLD_SPAN] from the seed. */
export const goldRow = (landedRow: number, offset: number) => landedRow + offset

export const colStart = (g: Grid, col: number) => g.t0 + col * g.colSecs
export const colOf = (g: Grid, tSecs: number) => Math.floor((tSecs - g.t0) / g.colSecs)
/** Row 0 is the band containing the anchor price; positive rows are higher prices. */
export const rowOf = (g: Grid, price: number) => Math.floor((price - g.anchor) / g.band)
export const rowLow = (g: Grid, row: number) => g.anchor + row * g.band

/** Chance the column's average price lands in `row`, seen from `price` at `nowSecs`. */
export function cellProbability(mine: Mine, g: Grid, price: number, nowSecs: number, col: number, row: number): number {
  const at = colStart(g, col)
  const h = Math.max(at - nowSecs, 1)
  const sd = Math.max(mine.sigma * price * Math.sqrt(h) * 0.85, g.band * 0.05)
  const lo = rowLow(g, row)
  let p = normCdf((lo + g.band - price) / sd) - normCdf((lo - price) / sd)
  // Thinly traded coins often print no trade for a column or more: the row the price is in now is at least as
  // likely as "no new price", stay^(columns ahead). Without this the obvious outcome would overpay.
  if (mine.stay && price >= lo && price < lo + g.band) p = Math.max(p, Math.pow(mine.stay, h / mine.colSecs))
  return Math.min(Math.max(p, 0.003), 0.98)
}

export function cellMultiplier(mine: Mine, g: Grid, price: number, nowSecs: number, col: number, row: number): number {
  const m = ((1 - HOUSE_EDGE) * (g.pay ?? 1)) / cellProbability(mine, g, price, nowSecs, col, row)
  return Math.min(Math.max(m, 1.02), MAX_MULTIPLIER)
}

/** The row a column landed in: the average of the samples in [start - 2 s, start + 0.3 s], `fallback` if none. */
export function settleRow(
  g: Grid,
  samples: { t: number; p: number }[],
  col: number,
  fallback: number,
): { avg: number; row: number } {
  const a = colStart(g, col)
  const inCol = samples.filter((s) => s.t >= a - 2 && s.t <= a + 0.3)
  const avg = inCol.length ? inCol.reduce((x, s) => x + s.p, 0) / inCol.length : fallback
  return { avg, row: rowOf(g, avg) }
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
  /** Gold vein: the charge hit the gold cell (its payout is GOLD_BOOST times). */
  gold?: boolean
}

export interface SettleEvent {
  charge: Charge
  hit: boolean
}

/** One dig session on one mine. */
export class DigSession {
  readonly grid: Grid
  charges: Charge[] = []
  /** Row each settled column landed in. */
  landed: Record<number, number> = {}
  /** Gold vein: the gold row of each settled column. */
  gold: Record<number, number> = {}
  /** When a timed session stops taking charges (Infinity: untimed). */
  readonly endsAt: number
  readonly goldMode: boolean
  /** (tSecs, price) samples for the rail. */
  samples: { t: number; p: number }[] = []
  private seq = 0
  private lastSettledCol = -1

  constructor(
    readonly mine: Mine,
    private feed: PriceFeed,
    nowSecs: number,
    opts: GridOptions & { durationSecs?: number } = {},
  ) {
    this.grid = makeGrid(mine, feed.price(mine.coinId), nowSecs, opts)
    this.goldMode = !!opts.gold
    this.endsAt = opts.durationSecs ? nowSecs + opts.durationSecs : Infinity
    this.lastSettledCol = colOf(this.grid, nowSecs)
    this.lastSampleAt = nowSecs
    this.samples.push({ t: nowSecs, p: feed.price(mine.coinId) })
  }

  get price(): number {
    return this.feed.price(this.mine.coinId)
  }

  /** Time of the last price sample. */
  lastSampleAt = -Infinity

  /**
   * Call often (a few times a second). Samples the feed about once a second and returns charges that settled.
   * `settleAt` lets the screen settle on its own (slightly delayed, smooth) clock; it defaults to now.
   */
  tick(nowSecs: number, settleAt: number = nowSecs): SettleEvent[] {
    if (nowSecs - this.lastSampleAt >= 0.95) {
      this.lastSampleAt = nowSecs
      this.feed.tick(nowSecs * 1000)
      this.samples.push({ t: nowSecs, p: this.price })
      if (this.samples.length > 600) this.samples.shift()
    }
    const events: SettleEvent[] = []
    while (colStart(this.grid, this.lastSettledCol + 1) <= settleAt) {
      this.lastSettledCol += 1
      events.push(...this.settleColumn(this.lastSettledCol))
    }
    return events
  }

  private settleColumn(col: number): SettleEvent[] {
    const { avg, row: winRow } = settleRow(this.grid, this.samples, col, this.price)
    this.landed[col] = winRow
    // Practice has no money at stake, so a local random offset is enough (the server uses a committed seed).
    const gold = this.goldMode
      ? goldRow(winRow, Math.floor(Math.random() * (2 * GOLD_SPAN + 1)) - GOLD_SPAN)
      : undefined
    if (gold !== undefined) this.gold[col] = gold
    const out: SettleEvent[] = []
    for (const c of this.charges) {
      if (c.col !== col || c.state !== 'armed') continue
      c.settledAvg = avg
      c.missBy = Math.abs(winRow - c.row)
      if (winRow === c.row) {
        c.state = 'hit'
        c.gold = gold === c.row
        c.payout = c.stake * c.multiplier * (c.gold ? GOLD_BOOST : 1)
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
    const start = colStart(this.grid, col)
    return start - nowSecs >= LOCK_SECS && start < this.endsAt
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

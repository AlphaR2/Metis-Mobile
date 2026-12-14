/**
 * Where prices come from. The UI and the Dig engine only know this interface.
 * Mock: a seeded random walk. Live (later): CoinGecko, polled or streamed. Cadence is the open question,
 * which is why the engine takes the column length from the mine instead of hard-coding it.
 */
export interface PriceFeed {
  readonly simulated: boolean
  /** Latest price for a CoinGecko id. */
  price(coinId: string): number
  /** Advance the feed to `nowMs` (the mock generates samples; a live feed would ignore this). */
  tick(nowMs: number): void
  subscribe(listener: (coinId: string, price: number, tMs: number) => void): () => void
}

export interface MockCoin {
  id: string
  start: number
  /** Volatility as a fraction of price per square-root second. */
  sigma: number
}

export const MOCK_COINS: MockCoin[] = [
  { id: 'solana', start: 142.18, sigma: 0.00045 },
  { id: 'bonk', start: 0.0000234, sigma: 0.0008 },
  { id: 'jupiter-exchange-solana', start: 0.82, sigma: 0.0006 },
  { id: 'dogwifcoin', start: 1.94, sigma: 0.0009 },
]

/** Small deterministic PRNG so tests and demos repeat. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9)
  const v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export class MockFeed implements PriceFeed {
  readonly simulated = true
  private prices = new Map<string, number>()
  private sigma = new Map<string, number>()
  private lastMs: number | null = null
  private listeners = new Set<(coinId: string, price: number, tMs: number) => void>()
  private rand: () => number
  /** Step between samples when the clock jumps. */
  constructor(
    seed = 7,
    private stepMs = 1000,
    coins: MockCoin[] = MOCK_COINS,
  ) {
    this.rand = mulberry32(seed)
    for (const c of coins) {
      this.prices.set(c.id, c.start)
      this.sigma.set(c.id, c.sigma)
    }
  }

  price(coinId: string): number {
    return this.prices.get(coinId) ?? 0
  }

  tick(nowMs: number): void {
    if (this.lastMs === null) {
      this.lastMs = nowMs
      return
    }
    // Catch up in fixed steps (at most 600) so a backgrounded app doesn't stall.
    let steps = 0
    while (this.lastMs + this.stepMs <= nowMs && steps < 600) {
      this.lastMs += this.stepMs
      steps += 1
      const dt = this.stepMs / 1000
      for (const [id, p] of this.prices) {
        const s = this.sigma.get(id) ?? 0.0005
        // Mild mean reversion keeps the demo line on screen.
        const next = Math.max(p * (1 + s * Math.sqrt(dt) * gaussian(this.rand)), p * 0.5)
        this.prices.set(id, next)
        for (const l of this.listeners) l(id, next, this.lastMs)
      }
    }
    if (steps === 600) this.lastMs = nowMs
  }

  subscribe(listener: (coinId: string, price: number, tMs: number) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

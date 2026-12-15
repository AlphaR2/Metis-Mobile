import { describe, expect, it } from 'vitest'

import {
  DigSession,
  GOLD_BOOST,
  GOLD_PAY,
  GOLD_SPAN,
  MINES,
  cellMultiplier,
  cellProbability,
  colOf,
  colStart,
  makeGrid,
  normCdf,
  rowOf,
  settleRow,
} from './dig-engine'
import { MockFeed } from './feed'

const sol = MINES[0]

describe('dig engine', () => {
  it('normCdf is sane', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 3)
    expect(normCdf(2)).toBeGreaterThan(0.97)
  })

  it('pays more for cells further from the price', () => {
    const g = makeGrid(sol, 142.18, 1000)
    const near = cellMultiplier(sol, g, 142.18, 1000, 3, 0)
    const far = cellMultiplier(sol, g, 142.18, 1000, 3, 8)
    expect(far).toBeGreaterThan(near)
    expect(near).toBeGreaterThan(1)
  })

  it('settles a charge the moment the cart reaches its column, and only pays a hit', () => {
    const feed = new MockFeed(3)
    const s = new DigSession(sol, feed, 1000)
    const c = s.plant(1000, 2, 0, 1, false)!
    expect(c.state).toBe('armed')
    let events = 0
    for (let t = 1001; t < 1000 + sol.colSecs * 4; t++) events += s.tick(t).length
    expect(events).toBe(1)
    expect(['hit', 'miss']).toContain(c.state)
    if (c.state === 'hit') expect(c.payout).toBeCloseTo(c.multiplier)
    expect(rowOf(s.grid, c.settledAvg!)).toBe(c.state === 'hit' ? c.row : rowOf(s.grid, c.settledAvg!))
  })

  it('refuses charges too close to the column start, and duplicates', () => {
    const s = new DigSession(sol, new MockFeed(1), 1000)
    expect(s.plant(1000 + sol.colSecs * 0 + 5, 0, 0, 1, false)).toBeNull()
    expect(s.plant(1000, 3, 1, 1, false)).not.toBeNull()
    expect(s.plant(1000, 3, 1, 1, false)).toBeNull()
  })
})

// The Dig server (metis-engine/tools/dig-server/rules.cjs) pins the same numbers in rules.test.cjs.
// If this fails, the screen and the server would disagree about prices or results: change both together.
describe('rules shared with the Dig server', () => {
  // A fixed mine for the vectors, so retuning the real mines doesn't move them.
  const mine = { ...MINES[0], id: 'vector', colSecs: 6, bandPct: 0.003, sigma: 0.00045, stay: undefined }
  const g = makeGrid(mine, 142.18, 1000003)

  it('builds the same grid', () => {
    expect(g).toEqual({ anchor: 142.18, band: 0.42654000000000003, colSecs: 6, t0: 1000002 })
  })

  it('prices cells the same', () => {
    const want: [number, number, number][] = [
      [0, 0, 1.02],
      [1, 0, 1.1162135583217434],
      [1, 1, 6.416401856166898],
      [2, -1, 10],
      [3, 2, 10],
      [5, -3, 10],
    ]
    for (const [c, r, m] of want) expect(cellMultiplier(mine, g, 142.5, 1000004.5, c, r)).toBeCloseTo(m, 10)
  })

  it('settles a column the same', () => {
    const s = [
      { t: g.t0 + 12 - 2.5, p: 142.0 },
      { t: g.t0 + 12 - 1.5, p: 142.3 },
      { t: g.t0 + 12 - 0.5, p: 142.9 },
      { t: g.t0 + 12 + 0.2, p: 143.1 },
      { t: g.t0 + 12 + 0.9, p: 150 },
    ]
    const r = settleRow(g, s, 2, 0)
    expect(r.row).toBe(1)
    expect(r.avg).toBeCloseTo(142.76666666666668, 10)
  })

  it('prices risk levels and gold vein the same', () => {
    const w = makeGrid(mine, 142.18, 1000003, { risk: 'wild', gold: true })
    expect(w).toEqual({ anchor: 142.18, band: 0.23459700000000003, colSecs: 6, t0: 1000002, pay: 0.875 })
    const want: [number, number, number][] = [
      [1, 0, 4.1500016822067005],
      [2, 1, 1.6390827948185027],
      [3, -2, 10],
    ]
    for (const [c, r, m] of want) expect(cellMultiplier(mine, w, 142.5, 1000004.5, c, r)).toBeCloseTo(m, 10)
    expect(makeGrid(mine, 142.18, 1000003, { risk: 'safe' }).band).toBeCloseTo(0.6824640000000001, 12)
    expect((GOLD_PAY * (2 * GOLD_SPAN + GOLD_BOOST)) / (2 * GOLD_SPAN + 1)).toBeCloseTo(1, 12)
  })

  it('never prices the current row below stay^(columns ahead)', () => {
    const m = { ...mine, stay: 0.97 }
    const g2 = makeGrid(m, 142.18, 1000003)
    const price = g2.anchor + g2.band / 2
    const col = colOf(g2, 1000003) + 1
    const h = colStart(g2, col) - 1000003
    expect(cellProbability(m, g2, price, 1000003, col, 0)).toBeCloseTo(Math.pow(0.97, h / 6), 12)
    expect(cellProbability(m, g2, price, 1000003, col, 1)).toBeLessThan(0.5)
  })
})

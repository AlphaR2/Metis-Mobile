import { describe, expect, it } from 'vitest'

import { DigSession, MINES, cellMultiplier, makeGrid, normCdf, rowOf } from './dig-engine'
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

  it('settles a charge when its column ends, and only pays a hit', () => {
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

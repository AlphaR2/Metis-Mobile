import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}))

import { usePlayer } from './store'

const charge = (over: object = {}) => ({
  id: 'c1',
  col: 1,
  row: 0,
  stake: 1,
  multiplier: 12,
  real: false,
  state: 'hit' as const,
  payout: 12,
  tier: 'diamond' as const,
  ...over,
})

describe('player store', () => {
  beforeEach(() => usePlayer.getState().resetAll())

  it('plants a charge: spends play money and earns half XP', () => {
    expect(usePlayer.getState().onPlant(charge({ state: 'armed' }))).toBe(true)
    const s = usePlayer.getState()
    expect(s.practice).toBe(999)
    expect(s.digs).toBe(1)
    expect(s.xp).toBeGreaterThan(0)
  })

  it('a practice diamond pays out, grants XP and a quarter of the Gold, and fills the vault', () => {
    usePlayer.getState().onSettle(charge(), { name: 'Sol Deeps', symbol: 'SOL' })
    const s = usePlayer.getState()
    expect(s.practice).toBe(1012)
    expect(s.finds).toBe(1)
    expect(s.gold).toBe(10)
    expect(s.vault[0].tier).toBe('diamond')
  })

  it('queues a level up when XP crosses the line', () => {
    usePlayer.setState({ xp: 95 })
    usePlayer.getState().onSettle(charge({ real: true }), { name: 'Sol Deeps', symbol: 'SOL' })
    expect(usePlayer.getState().level).toBe(2)
    expect(usePlayer.getState().popLevelUp()?.level).toBe(2)
  })

  it('claims the daily chest once a day and buys cosmetics with Gold', () => {
    expect(usePlayer.getState().claimDaily('2026-12-13')).toBe(true)
    expect(usePlayer.getState().claimDaily('2026-12-13')).toBe(false)
    usePlayer.setState({ gold: 2000 })
    expect(usePlayer.getState().buy('char-girl')).toBe(true)
    expect(usePlayer.getState().gold).toBe(800)
    expect(usePlayer.getState().buy('char-robot')).toBe(false)
  })
})

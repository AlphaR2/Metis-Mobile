import { describe, expect, it } from 'vitest'

import { addGold, addXp, practiceScale, rewardFor, tierFor, titleFor, xpToNext } from './progression'

describe('progression', () => {
  it('needs about 4,000 XP at level 12', () => {
    expect(xpToNext(12)).toBe(3990)
    expect(xpToNext(1)).toBe(100)
  })

  it('picks the tier from the multiplier', () => {
    expect([1.5, 3, 12, 64].map(tierFor)).toEqual(['coin', 'emerald', 'diamond', 'relic'])
  })

  it('levels up and pays the reward', () => {
    const { next, levelUps } = addXp({ level: 1, xp: 90, gold: 0, freeCharges: 0 }, 30)
    expect(next.level).toBe(2)
    expect(next.xp).toBe(20)
    expect(levelUps).toHaveLength(1)
    expect(next.gold).toBe(rewardFor(2).gold)
    expect(next.freeCharges).toBe(10)
  })

  it('can roll over several levels at once', () => {
    const { next, levelUps } = addXp({ level: 1, xp: 0, gold: 0, freeCharges: 0 }, 1000)
    expect(levelUps.length).toBeGreaterThan(2)
    expect(next.level).toBe(levelUps[levelUps.length - 1].level)
  })

  it('titles and gold', () => {
    expect(titleFor(9)).toBe('Rookie')
    expect(titleFor(12)).toBe('Digger')
    expect(addGold({ level: 1, xp: 0, gold: 5, freeCharges: 0 }, 15).gold).toBe(20)
    expect(practiceScale(false)).toEqual({ xp: 0.5, gold: 0.25 })
  })
})

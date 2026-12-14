/**
 * XP, Gold and levels. Pure functions, no React. Rules follow `_notes/metis-progression-spec.md`:
 * XP rewards activity only (never stake size), Gold is cosmetic, levels run 1 to 50.
 */
export const MAX_LEVEL = 50

/** XP needed to go from `level` to `level + 1`, about 96 x level^1.5, rounded to 10. */
export function xpToNext(level: number): number {
  return Math.round((96 * Math.pow(level, 1.5)) / 10) * 10
}

export type Tier = 'coin' | 'emerald' | 'diamond' | 'relic'

export const TIERS: Record<Tier, { label: string; xp: number; gold: number }> = {
  coin: { label: 'Coins', xp: 10, gold: 5 },
  emerald: { label: 'Emerald', xp: 25, gold: 15 },
  diamond: { label: 'Diamond', xp: 60, gold: 40 },
  relic: { label: 'Relic chest', xp: 150, gold: 120 },
}

export const XP_PER_CHARGE = 5
export const XP_PER_JOB = 100
export const XP_DAILY_CHEST = 50

/** The tier a payout multiplier falls in: coin under 3x, emerald 3-10x, diamond 10-30x, relic 30x and up. */
export function tierFor(multiplier: number): Tier {
  if (multiplier >= 30) return 'relic'
  if (multiplier >= 10) return 'diamond'
  if (multiplier >= 3) return 'emerald'
  return 'coin'
}

export function titleFor(level: number): string {
  if (level >= 50) return 'Mine Baron'
  if (level >= 40) return 'Tunnel Boss'
  if (level >= 30) return 'Foreman'
  if (level >= 20) return 'Prospector'
  if (level >= 10) return 'Digger'
  return 'Rookie'
}

export interface LevelReward {
  gold: number
  charges?: number
  unlock?: string
}

/** What reaching `level` pays out. Gold every level, charges on even levels, an unlock every few. */
export function rewardFor(level: number): LevelReward {
  const reward: LevelReward = { gold: 50 * level }
  if (level % 2 === 0) reward.charges = 10
  if (level === 14) reward.unlock = 'Neon cart'
  else if (level === 15) reward.unlock = 'New mine: Deep Shaft'
  else if (level === 16) reward.unlock = 'Pink lantern'
  else if (level === 25) reward.unlock = 'New mine: Crystal Vault'
  else if (level === 35) reward.unlock = 'New mine: Core'
  return reward
}

export interface Progress {
  level: number
  xp: number
  gold: number
  /** Free practice charges handed out by level-ups. */
  freeCharges: number
}

export interface LevelUp {
  level: number
  reward: LevelReward
}

/** Add XP, rolling over into as many levels as it pays for. Returns the new state and each level reached. */
export function addXp(p: Progress, amount: number): { next: Progress; levelUps: LevelUp[] } {
  let { level, xp, gold, freeCharges } = p
  xp += Math.max(0, Math.round(amount))
  const levelUps: LevelUp[] = []
  while (level < MAX_LEVEL && xp >= xpToNext(level)) {
    xp -= xpToNext(level)
    level += 1
    const reward = rewardFor(level)
    gold += reward.gold
    freeCharges += reward.charges ?? 0
    levelUps.push({ level, reward })
  }
  if (level >= MAX_LEVEL) xp = Math.min(xp, xpToNext(MAX_LEVEL - 1))
  return { next: { level, xp, gold, freeCharges }, levelUps }
}

export function addGold(p: Progress, amount: number): Progress {
  return { ...p, gold: p.gold + Math.max(0, Math.round(amount)) }
}

/** Practice rounds earn half XP and a quarter of the Gold, so they cannot be farmed. */
export function practiceScale(real: boolean): { xp: number; gold: number } {
  return real ? { xp: 1, gold: 1 } : { xp: 0.5, gold: 0.25 }
}

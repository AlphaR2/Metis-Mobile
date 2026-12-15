/**
 * Everything the player owns, in one persisted store. It is the mock backend's memory: balances, profile,
 * XP/Gold, finds, jobs. A live backend later replaces the actions that move money or grant XP; the screens keep
 * reading the same state.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { CharacterId } from '@/art'
import type { Charge } from '@/data/dig-engine'
import {
  addGold,
  addXp,
  practiceScale,
  TIERS,
  XP_DAILY_CHEST,
  XP_PER_CHARGE,
  XP_PER_JOB,
  type LevelUp,
  type Tier,
} from './progression'

export type Mode = 'practice' | 'real'

export interface Find {
  id: string
  tier: Tier
  multiplier: number
  payout: number
  mine: string
  symbol: string
  real: boolean
  at: number
}

export interface Job {
  id: string
  title: string
  goal: number
  progress: number
  gold: number
  claimed: boolean
}

export interface CosmeticItem {
  id: string
  kind: 'character' | 'cart' | 'lantern' | 'trail'
  name: string
  price: number
  level: number
}

export const SHOP: CosmeticItem[] = [
  { id: 'char-girl', kind: 'character', name: 'Rox', price: 1200, level: 1 },
  { id: 'char-prospector', kind: 'character', name: 'Gus', price: 1200, level: 1 },
  { id: 'char-robot', kind: 'character', name: 'Bolt', price: 0, level: 30 },
  { id: 'cart-neon', kind: 'cart', name: 'Neon cart', price: 900, level: 14 },
  { id: 'lantern-pink', kind: 'lantern', name: 'Pink lantern', price: 700, level: 16 },
  { id: 'trail-cyan', kind: 'trail', name: 'Cyan spark trail', price: 600, level: 1 },
]

const freshJobs = (): Job[] => [
  { id: 'emeralds', title: 'Find 3 emeralds', goal: 3, progress: 0, gold: 100, claimed: false },
  { id: 'charges', title: 'Plant 20 charges', goal: 20, progress: 0, gold: 60, claimed: false },
  { id: 'streak', title: 'Hit 3 finds in a row', goal: 3, progress: 0, gold: 80, claimed: false },
]

export interface PlayerState {
  onboarded: boolean
  storySeen: boolean
  walletName: string | null
  character: CharacterId
  displayName: string
  username: string
  level: number
  xp: number
  gold: number
  freeCharges: number
  practice: number
  usdc: number
  mode: Mode
  stake: number
  digs: number
  finds: number
  streak: number
  bestStreak: number
  volume: number
  pnl: number
  vault: Find[]
  owned: string[]
  equipped: { character: CharacterId; cart: string | null; lantern: string | null; trail: string | null }
  jobs: Job[]
  dailyDay: number
  dailyClaimedOn: string | null
  loginStreak: number
  levelUpQueue: LevelUp[]
  seenTour: boolean
  startDone: boolean

  // actions
  finishStory(): void
  connectWallet(name: string): void
  createProfile(p: { character: CharacterId; displayName: string; username: string }): void
  setMode(m: Mode): void
  setStake(n: number): void
  onPlant(charge: Charge): boolean
  onSettle(charge: Charge, mine: { name: string; symbol: string }): void
  claimDaily(today: string): boolean
  claimJob(id: string): void
  deposit(n: number): void
  withdraw(n: number): boolean
  buy(id: string): boolean
  equip(id: string): void
  topUpPractice(): void
  popLevelUp(): LevelUp | undefined
  markTour(): void
  finishStart(): void
  resetAll(): void
}

const initial = {
  onboarded: false,
  storySeen: false,
  walletName: null as string | null,
  character: 'mole' as CharacterId,
  displayName: '',
  username: '',
  level: 1,
  xp: 0,
  gold: 0,
  freeCharges: 0,
  practice: 1000,
  usdc: 25,
  mode: 'practice' as Mode,
  stake: 1,
  digs: 0,
  finds: 0,
  streak: 0,
  bestStreak: 0,
  volume: 0,
  pnl: 0,
  vault: [] as Find[],
  owned: ['char-mole'],
  equipped: { character: 'mole' as CharacterId, cart: null, lantern: null, trail: null },
  jobs: freshJobs(),
  dailyDay: 0,
  dailyClaimedOn: null as string | null,
  loginStreak: 0,
  levelUpQueue: [] as LevelUp[],
  seenTour: false,
  startDone: false,
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => {
      const grantXp = (amount: number) => {
        const s = get()
        const { next, levelUps } = addXp({ level: s.level, xp: s.xp, gold: s.gold, freeCharges: s.freeCharges }, amount)
        set({ ...next, levelUpQueue: [...s.levelUpQueue, ...levelUps] })
      }
      const grantGold = (amount: number) => {
        const s = get()
        set({ gold: addGold({ level: s.level, xp: s.xp, gold: s.gold, freeCharges: s.freeCharges }, amount).gold })
      }
      const bumpJob = (id: string, by: number, reset = false) =>
        set((s) => ({
          jobs: s.jobs.map((j) =>
            j.id === id && !j.claimed ? { ...j, progress: reset ? 0 : Math.min(j.goal, j.progress + by) } : j,
          ),
        }))
      return {
        ...initial,
        finishStory: () => set({ storySeen: true }),
        connectWallet: (name) => set({ walletName: name }),
        createProfile: ({ character, displayName, username }) =>
          set((s) => ({
            character,
            displayName,
            username,
            onboarded: true,
            equipped: { ...s.equipped, character },
            owned: s.owned.includes('char-' + character) ? s.owned : [...s.owned, 'char-' + character],
          })),
        setMode: (mode) => set({ mode }),
        setStake: (stake) => set({ stake }),
        onPlant: (charge) => {
          const s = get()
          const free = s.mode === 'practice' && s.freeCharges > 0 ? 1 : 0
          const cost = free ? 0 : charge.stake
          if (s.mode === 'real') {
            if (s.usdc < cost) return false
            set({ usdc: s.usdc - cost, volume: s.volume + cost, digs: s.digs + 1 })
          } else {
            if (s.practice < cost) return false
            set({ practice: s.practice - cost, freeCharges: s.freeCharges - free, digs: s.digs + 1 })
          }
          grantXp(XP_PER_CHARGE * practiceScale(s.mode === 'real').xp)
          bumpJob('charges', 1)
          return true
        },
        onSettle: (charge, mine) => {
          const s = get()
          const real = charge.real
          if (charge.state === 'hit' && charge.payout && charge.tier) {
            const scale = practiceScale(real)
            const t = TIERS[charge.tier]
            const find: Find = {
              id: charge.id + Date.now(),
              tier: charge.tier,
              multiplier: charge.multiplier,
              payout: charge.payout,
              mine: mine.name,
              symbol: mine.symbol,
              real,
              at: Date.now(),
            }
            if (real) set({ usdc: s.usdc + charge.payout, pnl: s.pnl + charge.payout - charge.stake })
            else set({ practice: s.practice + charge.payout })
            set((x) => ({
              finds: x.finds + 1,
              streak: x.streak + 1,
              bestStreak: Math.max(x.bestStreak, x.streak + 1),
              vault: [find, ...x.vault].slice(0, 200),
            }))
            grantXp(t.xp * scale.xp)
            grantGold(t.gold * scale.gold)
            if (charge.tier === 'emerald') bumpJob('emeralds', 1)
            bumpJob('streak', 1)
          } else {
            if (real) set({ pnl: s.pnl - charge.stake })
            set({ streak: 0 })
            bumpJob('streak', 0, true)
          }
        },
        claimDaily: (today) => {
          const s = get()
          if (s.dailyClaimedOn === today) return false
          const day = (s.dailyDay % 7) + 1
          set({ dailyDay: day, dailyClaimedOn: today, loginStreak: s.loginStreak + 1, freeCharges: s.freeCharges + 3 })
          grantGold(day === 7 ? 200 : 25 * day)
          grantXp(XP_DAILY_CHEST)
          return true
        },
        claimJob: (id) => {
          const j = get().jobs.find((x) => x.id === id)
          if (!j || j.claimed || j.progress < j.goal) return
          set((s) => ({ jobs: s.jobs.map((x) => (x.id === id ? { ...x, claimed: true } : x)) }))
          grantGold(j.gold)
          grantXp(XP_PER_JOB)
        },
        deposit: (n) => set((s) => ({ usdc: s.usdc + n })),
        withdraw: (n) => {
          if (n > get().usdc) return false
          set((s) => ({ usdc: s.usdc - n }))
          return true
        },
        buy: (id) => {
          const item = SHOP.find((i) => i.id === id)
          const s = get()
          if (!item || s.owned.includes(id) || s.gold < item.price || s.level < item.level) return false
          set({ gold: s.gold - item.price, owned: [...s.owned, id] })
          return true
        },
        equip: (id) => {
          const item = SHOP.find((i) => i.id === id)
          const s = get()
          if (!s.owned.includes(id)) return
          if (id.startsWith('char-')) {
            const c = id.slice(5) as CharacterId
            set({ equipped: { ...s.equipped, character: c }, character: c })
          } else if (item) set({ equipped: { ...s.equipped, [item.kind]: id } })
        },
        topUpPractice: () => set({ practice: 1000 }),
        popLevelUp: () => {
          const [first, ...rest] = get().levelUpQueue
          if (first) set({ levelUpQueue: rest })
          return first
        },
        markTour: () => set({ seenTour: true }),
        finishStart: () => set({ startDone: true }),
        resetAll: () => set({ ...initial, jobs: freshJobs() }),
      }
    },
    { name: 'metis-player-v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
)

export const MOCK_LEADERBOARD = [
  { name: 'Mr Dig', handle: '@mrdig', character: 'girl' as CharacterId, pnl: 6714.75 },
  { name: 'Needle Queen', handle: '@needleq', character: 'robot' as CharacterId, pnl: 3095.71 },
  { name: 'Ore Boy', handle: '@oreboy', character: 'prospector' as CharacterId, pnl: 911.15 },
  { name: 'ada.sol', handle: '@ada', character: 'mole' as CharacterId, pnl: 218.66 },
  { name: 'hodl king', handle: '@hodlking', character: 'girl' as CharacterId, pnl: 211.9 },
]

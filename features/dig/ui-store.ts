import { create } from 'zustand'

import type { Risk } from '@/data/dig-engine'
import type { SessionView } from '@/data/dig-live'

export interface Summary {
  mine: string
  planted: number
  finds: number
  net: number
  xp: number
  gold: number
  best: string | null
  real: boolean
  seconds: number
  /** Real sessions: what the vault paid back, and the settle transaction. */
  payout?: number | null
  deposit?: number
  settleSig?: string | null
}

/** A real session that has just opened, handed from the setup screen to the board. */
export interface LiveStart {
  id: string
  token: string
  first: SessionView
}

/** A practice session's settings, chosen in the play modal. */
export interface PracticeStart {
  durationSecs: number
  risk: Risk
  gold: boolean
}

/** Which mine is picked for the next dig, and the last shift report. Not persisted. */
export const useDigUi = create<{
  mineId: string
  setMine: (id: string) => void
  summary: Summary | null
  setSummary: (s: Summary | null) => void
  live: LiveStart | null
  setLive: (l: LiveStart | null) => void
  practice: PracticeStart | null
  setPractice: (p: PracticeStart | null) => void
  /** Settings last used in the play modal, so the next open starts from them. */
  risk: Risk
  gold: boolean
  durationSecs: number | null
  setChoice: (c: Partial<{ risk: Risk; gold: boolean; durationSecs: number | null }>) => void
  /** Set by screens that send the player to the Dig world to start a game: it opens the play modal. */
  wantPlay: boolean
  setWantPlay: (v: boolean) => void
}>((set) => ({
  mineId: 'sol',
  setMine: (mineId) => set({ mineId }),
  summary: null,
  setSummary: (summary) => set({ summary }),
  live: null,
  setLive: (live) => set({ live }),
  practice: null,
  setPractice: (practice) => set({ practice }),
  risk: 'normal',
  gold: false,
  durationSecs: null,
  setChoice: (c) => set(c),
  wantPlay: false,
  setWantPlay: (wantPlay) => set({ wantPlay }),
}))

// Development builds only: lets a local end-to-end test hand a session to the board without a wallet app.
if (__DEV__) (globalThis as { __digUi?: typeof useDigUi }).__digUi = useDigUi

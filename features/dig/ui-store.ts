import { create } from 'zustand'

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
}

/** Which mine is picked for the next dig, and the last shift report. Not persisted. */
export const useDigUi = create<{
  mineId: string
  setMine: (id: string) => void
  summary: Summary | null
  setSummary: (s: Summary | null) => void
}>((set) => ({
  mineId: 'sol',
  setMine: (mineId) => set({ mineId }),
  summary: null,
  setSummary: (summary) => set({ summary }),
}))

import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface RecentMatch {
  id: string
  home: string
  away: string
  at: number
}

/** The matches this phone started, newest first, so the App tab can reopen them. */
export const useRecent = create<{ list: RecentMatch[]; add: (m: RecentMatch) => void }>()(
  persist(
    (set) => ({
      list: [],
      add: (m) => set((s) => ({ list: [m, ...s.list.filter((x) => x.id !== m.id)].slice(0, 8) })),
    }),
    { name: 'metis-recent-matches', storage: createJSONStorage(() => AsyncStorage) },
  ),
)

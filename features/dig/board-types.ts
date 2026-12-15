/** Shared by the play screen and the Skia board; kept apart so the screen can load before Skia does on web. */

/** Screen time runs this many seconds behind the wall clock so the line always glides toward a known price. */
export const DELAY = 1.1

export interface Effect {
  id: number
  c: number
  r: number
  kind: 'hit' | 'miss' | 'gold'
  text: string
}

export interface BoardProps {
  /** A practice DigSession or a real LiveDig: the board only reads these. */
  session: BoardSource
  width: number
  height: number
  top: number
  bottom: number
  /** Bumps whenever samples or charges change. */
  version: number
  effects: Effect[]
  onCell: (c: number, r: number) => void
}

export interface BoardSource {
  grid: import('@/data/dig-engine').Grid
  samples: { t: number; p: number }[]
  charges: import('@/data/dig-engine').Charge[]
  landed: Record<number, number>
  /** Gold vein: the gold row of each settled column. */
  gold?: Record<number, number>
  multiplier(nowSecs: number, col: number, row: number): number
  /** Seconds between the board clock and the first column that can still be planted. Defaults to LOCK_SECS. */
  lockSecs?: number
  /** Timed sessions: columns starting at or after this cannot be planted (same clock as the board). */
  endsAt?: number
}

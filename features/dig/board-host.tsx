import DigBoard from './board'
import type { BoardProps } from './board-types'

/** Native: Skia is linked into the app, render the board directly. */
export function BoardHost(props: BoardProps) {
  return <DigBoard {...props} />
}

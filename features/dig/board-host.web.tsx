import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web'

import type { BoardProps } from './board-types'

/** Browser preview: load CanvasKit (public/canvaskit.wasm) before the Skia board. */
export function BoardHost(props: BoardProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./board')}
      componentProps={props}
    />
  )
}

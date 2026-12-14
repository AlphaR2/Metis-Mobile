export type DataMode = 'mock' | 'live'

/** Chosen once by `EXPO_PUBLIC_DATA_MODE`. Default is mock. */
export function dataMode(): DataMode {
  return process.env.EXPO_PUBLIC_DATA_MODE === 'live' ? 'live' : 'mock'
}

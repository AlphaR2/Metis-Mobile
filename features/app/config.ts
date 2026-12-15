/** Where the App tab talks to. Both are public addresses; nothing secret ships in the APK. */
const DIG = process.env.EXPO_PUBLIC_DIG_URL ?? ''

/** The aggregator: lists markets, builds transactions, reads positions. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')

/** The demo director's phone door on the worker (same host as Dig). It adds its own key on the server. */
export const DIRECTOR_URL = DIG ? `${DIG.replace(/\/+$/, '')}/m` : ''

export const appConfigured = API_URL !== '' && DIRECTOR_URL !== ''

/** The programs a transaction from the aggregator may invoke. Pinned here so a bad server cannot widen them. */
export const METIS_PROGRAMS: Record<string, string> = {
  D9qzpMLYPvUXv9GTtoQ61PdLDeLkrjs83chFHvbusnCd: 'Metis',
  H5wQkTLZcjrSssh7NeKygRTcwXqVYJRPGTUUqdkrmLj4: 'Metis oracle',
  GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y: 'pm-AMM live market',
  MNFSTqtC93rEfYHB6hF82sKdZpUDFWkViLByLd1k1Ms: 'Manifest order book',
}

export const COMMON_PROGRAMS: Record<string, string> = {
  '11111111111111111111111111111111': 'System',
  TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: 'Token',
  TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: 'Token-2022',
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: 'Associated token',
  ComputeBudget111111111111111111111111111111: 'Compute budget',
  MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr: 'Memo',
  Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo: 'Memo',
}

export const ALLOWED_PROGRAMS: Record<string, string> = { ...COMMON_PROGRAMS, ...METIS_PROGRAMS }

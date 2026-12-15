import { getBase58Encoder } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { METIS_PROGRAMS } from './config'
import { cents, parseAmount, usd, winsIf } from './money'
import { buildResponse, match, type BuildResponse } from './schemas'
import { checkBuild, parseTx } from './tx-check'

const enc = getBase58Encoder()
const key = (a: string) => Uint8Array.from(enc.encode(a))
const WALLET = '2Zv1Qgot9kqHigGZ6rTS6oAf6EZH3gYcAsqg1baod3ij'
const CORE = 'D9qzpMLYPvUXv9GTtoQ61PdLDeLkrjs83chFHvbusnCd'
const SYSTEM = '11111111111111111111111111111111'
const EVIL = 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS'

/** A legacy transaction: one empty signature, the given accounts, and one instruction per program index. */
function tx(accounts: string[], programIdx: number[], opts: { v0?: boolean; tables?: number } = {}): string {
  const out: number[] = [1, ...new Array(64).fill(0)]
  if (opts.v0) out.push(0x80)
  out.push(1, 0, 0) // header
  out.push(accounts.length)
  for (const a of accounts) out.push(...key(a))
  out.push(...new Array(32).fill(7)) // blockhash
  out.push(programIdx.length)
  for (const p of programIdx) out.push(p, 0, 0) // no accounts, no data
  if (opts.v0) out.push(opts.tables ?? 0)
  return Buffer.from(Uint8Array.from(out)).toString('base64')
}

const build = (transaction: string, over: Partial<BuildResponse> = {}): BuildResponse => ({
  venue_id: 'metis',
  kind: 'buy_shares',
  transaction,
  venue_ref: 'ref',
  expires_at: 9_999_999_999,
  expires_in_secs: 60,
  required_signers: [WALLET],
  cost: { total_usdc: '10', lines: [] },
  ...over,
})

describe('parseTx', () => {
  it('reads the fee payer and the programs', () => {
    const p = parseTx(Uint8Array.from(atob(tx([WALLET, CORE, SYSTEM], [1, 2])), (c) => c.charCodeAt(0)))
    expect(p.feePayer).toBe(WALLET)
    expect(p.programs).toEqual([CORE, SYSTEM])
  })
  it('refuses a truncated transaction', () => {
    const bytes = Uint8Array.from(atob(tx([WALLET, CORE], [1])), (c) => c.charCodeAt(0)).slice(0, 90)
    expect(() => parseTx(bytes)).toThrow()
  })
})

describe('checkBuild', () => {
  it('passes a transaction that pays from the wallet and calls only known programs', () => {
    expect(checkBuild(build(tx([WALLET, CORE, SYSTEM], [1, 2])), WALLET, 10).ok).toBe(true)
  })
  it('refuses an unknown program', () => {
    const r = checkBuild(build(tx([WALLET, EVIL], [1])), WALLET)
    expect(r.ok).toBe(false)
  })
  it('refuses when someone else pays the fee', () => {
    expect(checkBuild(build(tx([CORE, WALLET], [0])), WALLET).ok).toBe(false)
  })
  it('refuses a transaction for another wallet', () => {
    expect(checkBuild(build(tx([WALLET, CORE], [1]), { required_signers: [CORE] }), WALLET).ok).toBe(false)
  })
  it('refuses lookup tables', () => {
    expect(checkBuild(build(tx([WALLET, CORE], [1], { v0: true, tables: 1 })), WALLET).ok).toBe(false)
  })
  it('accepts a v0 transaction with no tables', () => {
    expect(checkBuild(build(tx([WALLET, CORE], [1], { v0: true })), WALLET).ok).toBe(true)
  })
  it('refuses a cost far above the stake', () => {
    const b = build(tx([WALLET, CORE], [1]), { cost: { total_usdc: '50', lines: [] } })
    expect(checkBuild(b, WALLET, 10).ok).toBe(false)
  })
  it('refuses a different venue', () => {
    expect(checkBuild(build(tx([WALLET, CORE], [1]), { venue_id: 'panta' }), WALLET).ok).toBe(false)
  })
  it('keeps the pinned Metis programs', () => {
    expect(Object.keys(METIS_PROGRAMS)).toContain(CORE)
  })
})

describe('schemas', () => {
  it('refuses a build with a non-decimal cost', () => {
    const bad = { ...build('AA=='), cost: { total_usdc: 'ten', lines: [] } }
    expect(buildResponse.safeParse(bad).success).toBe(false)
  })
  it('refuses an oversized transaction', () => {
    expect(buildResponse.safeParse(build('A'.repeat(2000))).success).toBe(false)
  })
  it('reads a director match', () => {
    const m = match.safeParse({
      id: 'abc',
      mode: 'mock',
      home: 'A',
      away: 'B',
      market: null,
      kickoff: 1,
      liveEndsAt: 2,
      stage: 'matching',
      now: 1,
      canPlay: false,
    })
    expect(m.success).toBe(true)
  })
  // the exact shape director.cjs view() sends: played is null on a new match, an object once played
  const fresh = {
    id: 'R176580000012',
    mode: 'real',
    home: 'A',
    away: 'B',
    market: null,
    kickoff: 100,
    liveEndsAt: 400,
    stage: 'creating',
    now: 1,
    played: null,
    error: null,
    canPlay: false,
    autoPlayAt: null,
    resultAt: 380,
    oracle: null,
    marketStatus: null,
    crowd: [],
    resultSource: 'football-data.org (a finished real match)',
  }
  it('reads a match the director has just created', () => {
    expect(match.safeParse(fresh).success).toBe(true)
  })
  it('reads a played match', () => {
    const played = { ...fresh, mode: 'mock', stage: 'result', played: { at: 300, home: 2, away: 1, auto: true } }
    expect(match.safeParse(played).success).toBe(true)
  })
})

describe('money', () => {
  it('formats dollars and cents', () => {
    expect(usd('1234.5')).toBe('$1,234.50')
    expect(cents('0.42')).toBe('42c')
    expect(cents(null)).toBe('-')
  })
  it('only accepts a plain positive amount', () => {
    expect(parseAmount('10')).toBe(10)
    expect(parseAmount('2.5')).toBe(2.5)
    expect(parseAmount('-1')).toBeNull()
    expect(parseAmount('1e3')).toBeNull()
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('')).toBeNull()
  })
  it('works out winnings, less 2% on the live market', () => {
    expect(winsIf(10, 0.5, false)).toBe(20)
    expect(winsIf(10, 0.5, true)).toBeCloseTo(19.6)
    expect(winsIf(10, 0, false)).toBeNull()
  })
})

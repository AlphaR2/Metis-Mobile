/**
 * Look inside a transaction the server built, before the wallet is asked to sign it.
 *
 * The server could be wrong or hacked, so the phone checks three things on its own: the wallet pays the fee, every
 * program the transaction calls is on the pinned list, and it does not hide accounts behind a lookup table. The
 * wallet's own prompt is the last line of defence; this is the one before it.
 */
import { getBase58Decoder } from '@solana/kit'

import { ALLOWED_PROGRAMS } from './config'
import type { BuildResponse } from './schemas'

const b58 = getBase58Decoder()

class Reader {
  at = 0
  constructor(readonly b: Uint8Array) {}
  u8() {
    if (this.at >= this.b.length) throw new Error('The transaction ends unexpectedly.')
    return this.b[this.at++]
  }
  /** Solana's compact-u16 length. */
  len() {
    let v = 0
    for (let i = 0; i < 3; i++) {
      const byte = this.u8()
      v |= (byte & 0x7f) << (7 * i)
      if ((byte & 0x80) === 0) return v
    }
    throw new Error('Bad length in the transaction.')
  }
  take(n: number) {
    if (this.at + n > this.b.length) throw new Error('The transaction ends unexpectedly.')
    const out = this.b.slice(this.at, this.at + n)
    this.at += n
    return out
  }
}

export interface ParsedTx {
  feePayer: string
  programs: string[]
  signerCount: number
  lookupTables: number
}

export function parseTx(bytes: Uint8Array): ParsedTx {
  const r = new Reader(bytes)
  const sigs = r.len()
  if (sigs < 1 || sigs > 12) throw new Error('Unexpected number of signatures.')
  r.take(sigs * 64)
  let first = r.u8()
  let versioned = false
  if (first & 0x80) {
    if ((first & 0x7f) !== 0) throw new Error('Unsupported transaction version.')
    versioned = true
    first = r.u8()
  }
  const signerCount = first
  r.take(2) // readonly counts
  const n = r.len()
  if (n < 1 || n > 256) throw new Error('Unexpected number of accounts.')
  const accounts: string[] = []
  for (let i = 0; i < n; i++) accounts.push(b58.decode(r.take(32)))
  r.take(32) // blockhash
  const count = r.len()
  const programs: string[] = []
  for (let i = 0; i < count; i++) {
    const idx = r.u8()
    const program = accounts[idx]
    if (!program) throw new Error('An instruction points at a missing account.')
    programs.push(program)
    r.take(r.len())
    r.take(r.len())
  }
  let lookupTables = 0
  if (versioned) lookupTables = r.len()
  return { feePayer: accounts[0], programs, signerCount, lookupTables }
}

export type TxCheck = { ok: true; programs: string[] } | { ok: false; reason: string }

/** The checks before signing. `wallet` is the connected address; `requestedUsdc` is what the person typed, if a buy. */
export function checkBuild(build: BuildResponse, wallet: string, requestedUsdc?: number): TxCheck {
  if (build.venue_id !== 'metis')
    return { ok: false, reason: 'This transaction is for a different market than the one you chose.' }
  if (!build.required_signers.includes(wallet)) return { ok: false, reason: 'This transaction is not for your wallet.' }
  let tx: ParsedTx
  try {
    tx = parseTx(Uint8Array.from(atob(build.transaction), (c) => c.charCodeAt(0)))
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'Could not read the transaction.' }
  }
  if (tx.feePayer !== wallet) return { ok: false, reason: 'Your wallet is not the one paying for this transaction.' }
  if (tx.lookupTables > 0) return { ok: false, reason: 'This transaction hides accounts, so it was refused.' }
  const unknown = tx.programs.find((p) => !ALLOWED_PROGRAMS[p])
  if (unknown)
    return { ok: false, reason: `It calls a program we do not recognise (${unknown.slice(0, 6)}…), so it was refused.` }
  if (requestedUsdc !== undefined && Number(build.cost.total_usdc) > requestedUsdc * 1.05 + 0.01) {
    return { ok: false, reason: 'The cost is higher than the amount you entered, so it was refused.' }
  }
  return { ok: true, programs: [...new Set(tx.programs.map((p) => ALLOWED_PROGRAMS[p]))] }
}

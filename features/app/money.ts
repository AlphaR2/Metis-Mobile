/** Money as the screens show it. The server sends decimal strings; these only format, they never decide. */
export const usd = (n: number | string, dp = 2) => {
  const v = typeof n === 'string' ? Number(n) : n
  if (!Number.isFinite(v)) return '$0.00'
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`
}

/** A price in 0..1 as cents: "42c". */
export const cents = (p: string | number | null | undefined) => {
  if (p === null || p === undefined) return '-'
  const v = Number(p)
  return Number.isFinite(v) ? `${Math.round(v * 100)}c` : '-'
}

/** What the person typed, as a positive amount with at most 6 decimals, or null. */
export function parseAmount(text: string): number | null {
  const t = text.trim()
  if (!/^\d+(\.\d{1,6})?$/.test(t)) return null
  const v = Number(t)
  return v > 0 && v <= 100_000 ? v : null
}

/** Rough winnings if the side wins: stake / price, less the live market's 2%. */
export function winsIf(stake: number, price: number, live: boolean): number | null {
  if (!(price > 0 && price < 1)) return null
  return (stake * (live ? 0.98 : 1)) / price
}

/** Shapes shared by the signer and the gateway. Money is a decimal string (USDC, 6 decimals). */
export interface CostLine {
  label: string
  amountUsdc: string
}

/** An action waiting for the wallet's signature. Metis never holds a key. */
export interface BuiltAction {
  ref: string
  kind: 'charge' | 'claim' | 'deposit' | 'withdraw'
  label: string
  /** Base64 transaction. The mock gateway sends a placeholder the mock signer accepts. */
  transaction: string
  expiresAt: number
  totalUsdc: string
  lines: CostLine[]
}

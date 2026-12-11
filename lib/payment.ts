import { PublicKey } from '@solana/web3.js'

export type TokenSymbol = 'SOL' | 'USDC'

export interface Token {
  symbol: TokenSymbol
  decimals: number
  mint?: string
}

export const TOKENS: Record<TokenSymbol, Token> = {
  SOL: { symbol: 'SOL', decimals: 9 },
  // Circle's USDC on devnet
  USDC: { symbol: 'USDC', decimals: 6, mint: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU' },
}

export interface PaymentRequest {
  recipient: PublicKey
  reference: PublicKey
  token: Token
  /** amount in the smallest unit (lamports for SOL) */
  units: bigint
  /** the price in Rupiah that the merchant typed */
  idr: number
}

/** Rupiah to token units, rounded up so the merchant is never short. */
export function idrToUnits(idr: number, idrPerToken: number, token: Token): bigint {
  if (!Number.isInteger(idr) || idr <= 0) throw new Error('Enter an amount in Rupiah')
  if (!(idrPerToken > 0)) throw new Error('No price available')
  return BigInt(Math.ceil((idr / idrPerToken) * 10 ** token.decimals))
}

export function unitsToDecimal(units: bigint, decimals: number): string {
  const text = units.toString().padStart(decimals + 1, '0')
  const whole = text.slice(0, -decimals)
  const fraction = text.slice(-decimals).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

export function decimalToUnits(value: string, decimals: number): bigint {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value)
  if (!match || (match[2]?.length ?? 0) > decimals) throw new Error('Invalid amount')
  return BigInt(match[1] + (match[2] ?? '').padEnd(decimals, '0'))
}

export function formatIdr(value: number): string {
  return (
    'Rp' +
    Math.round(value)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  )
}

/** Solana Pay transfer request URL. The Rupiah price travels in the memo-free `message` field. */
export function encodePaymentUrl(request: PaymentRequest): string {
  const params = [
    ['amount', unitsToDecimal(request.units, request.token.decimals)],
    ...(request.token.mint ? [['spl-token', request.token.mint]] : []),
    ['reference', request.reference.toBase58()],
    ['label', 'BayarQR'],
    ['message', `IDR ${request.idr}`],
  ]
  const query = params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')
  return `solana:${request.recipient.toBase58()}?${query}`
}

export function parsePaymentUrl(url: string): PaymentRequest {
  const match = /^solana:([1-9A-HJ-NP-Za-km-z]{32,44})\?(.+)$/.exec(url.trim())
  if (!match) throw new Error('This is not a Solana payment code')

  const params = new Map<string, string>()
  for (const pair of match[2].split('&')) {
    const [key, value = ''] = pair.split('=')
    if (params.has(key)) throw new Error('Payment code has a repeated field')
    params.set(key, decodeURIComponent(value))
  }

  const mint = params.get('spl-token')
  const token = Object.values(TOKENS).find((t) => t.mint === mint)
  if (!token) throw new Error('This token is not supported')

  const amount = params.get('amount')
  const reference = params.get('reference')
  const idr = /^IDR (\d+)$/.exec(params.get('message') ?? '')
  if (!amount || !reference || !idr) throw new Error('Payment code is incomplete')

  const units = decimalToUnits(amount, token.decimals)
  if (units <= 0n) throw new Error('Invalid amount')

  return {
    recipient: new PublicKey(match[1]),
    reference: new PublicKey(reference),
    token,
    units,
    idr: Number(idr[1]),
  }
}

/**
 * How far the requested crypto amount is from the Rupiah price shown to the payer.
 * 0.05 means the payer would send 5% more than the label says.
 */
export function priceGap(request: PaymentRequest, idrPerToken: number): number {
  const worth = (Number(request.units) / 10 ** request.token.decimals) * idrPerToken
  return worth / request.idr - 1
}

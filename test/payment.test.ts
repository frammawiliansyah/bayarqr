import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Keypair } from '@solana/web3.js'
import { paymentInstructions, receivedUnits } from '../lib/chain.ts'
import {
  TOKENS,
  decimalToUnits,
  encodePaymentUrl,
  formatIdr,
  idrToUnits,
  parsePaymentUrl,
  priceGap,
  unitsToDecimal,
} from '../lib/payment.ts'

const recipient = Keypair.generate().publicKey
const reference = Keypair.generate().publicKey
const payer = Keypair.generate().publicKey
const sol = { recipient, reference, token: TOKENS.SOL, units: 47_150_000n, idr: 50000 }
const usdc = { recipient, reference, token: TOKENS.USDC, units: 2_715_000n, idr: 50000 }

test('converts Rupiah to token units and rounds up', () => {
  assert.equal(idrToUnits(50000, 1_000_000, TOKENS.SOL), 50_000_000n)
  assert.equal(idrToUnits(10000, 18000, TOKENS.USDC), 555_556n)
  assert.throws(() => idrToUnits(0, 18000, TOKENS.USDC))
  assert.throws(() => idrToUnits(1000.5, 18000, TOKENS.USDC))
  assert.throws(() => idrToUnits(1000, 0, TOKENS.USDC))
})

test('formats amounts', () => {
  assert.equal(unitsToDecimal(47_150_000n, 9), '0.04715')
  assert.equal(unitsToDecimal(2_000_000n, 6), '2')
  assert.equal(decimalToUnits('0.04715', 9), 47_150_000n)
  assert.throws(() => decimalToUnits('1.0000001', 6))
  assert.throws(() => decimalToUnits('1e5', 6))
  assert.equal(formatIdr(1250000), 'Rp1.250.000')
})

test('payment url survives a round trip', () => {
  for (const request of [sol, usdc]) {
    const parsed = parsePaymentUrl(encodePaymentUrl(request))
    assert.equal(parsed.recipient.toBase58(), recipient.toBase58())
    assert.equal(parsed.reference.toBase58(), reference.toBase58())
    assert.equal(parsed.token.symbol, request.token.symbol)
    assert.equal(parsed.units, request.units)
    assert.equal(parsed.idr, 50000)
  }
})

test('rejects codes that are not safe to pay', () => {
  const url = encodePaymentUrl(sol)
  assert.throws(() => parsePaymentUrl('https://example.com'))
  assert.throws(() => parsePaymentUrl(url + '&amount=9'))
  assert.throws(() => parsePaymentUrl(url + `&spl-token=${Keypair.generate().publicKey.toBase58()}`))
  assert.throws(() => parsePaymentUrl(url.replace(/&message=.*/, '')))
})

test('spots a code asking for more than its Rupiah label', () => {
  assert.ok(Math.abs(priceGap(sol, 1_060_445)) < 0.001)
  assert.ok(priceGap({ ...sol, units: sol.units * 10n }, 1_060_445) > 8)
})

test('builds a transfer tagged with the reference', () => {
  const solIx = paymentInstructions(payer, sol)
  assert.equal(solIx.length, 1)
  assert.equal(solIx[0].keys.at(-1)?.pubkey.toBase58(), reference.toBase58())

  const usdcIx = paymentInstructions(payer, usdc)
  assert.equal(usdcIx.length, 2)
  assert.equal(usdcIx[1].keys.at(-1)?.pubkey.toBase58(), reference.toBase58())
})

test('only counts money that reached the merchant', () => {
  const key = (k: typeof recipient) => ({ pubkey: k })
  const tx: any = {
    meta: { err: null, preBalances: [1_000_000_000, 0], postBalances: [952_845_000, 47_150_000] },
    transaction: { message: { accountKeys: [key(payer), key(recipient)] } },
  }
  assert.equal(receivedUnits(tx, sol), 47_150_000n)
  assert.equal(receivedUnits({ ...tx, meta: { ...tx.meta, err: 'failed' } }, sol), 0n)

  const balance = (owner: string, mint: string, amount: string) => ({ owner, mint, uiTokenAmount: { amount } })
  const tokenTx: any = {
    ...tx,
    meta: {
      err: null,
      preTokenBalances: [],
      postTokenBalances: [balance(recipient.toBase58(), TOKENS.USDC.mint!, '2715000')],
    },
  }
  assert.equal(receivedUnits(tokenTx, usdc), 2_715_000n)
  tokenTx.meta.postTokenBalances = [balance(recipient.toBase58(), Keypair.generate().publicKey.toBase58(), '2715000')]
  assert.equal(receivedUnits(tokenTx, usdc), 0n)
})

import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token'
import {
  Connection,
  type ParsedTransactionWithMeta,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js'
import type { PaymentRequest } from './payment'

export function paymentInstructions(payer: PublicKey, request: PaymentRequest): TransactionInstruction[] {
  const { recipient, reference, token, units } = request
  const instructions: TransactionInstruction[] = []
  let transfer: TransactionInstruction

  if (token.mint) {
    const mint = new PublicKey(token.mint)
    const from = getAssociatedTokenAddressSync(mint, payer)
    const to = getAssociatedTokenAddressSync(mint, recipient, true)
    // a new merchant may not have a USDC account yet
    instructions.push(createAssociatedTokenAccountIdempotentInstruction(payer, to, recipient, mint))
    transfer = createTransferCheckedInstruction(from, mint, to, payer, units, token.decimals)
  } else {
    transfer = SystemProgram.transfer({ fromPubkey: payer, toPubkey: recipient, lamports: units })
  }

  // the reference lets the merchant find this exact payment on chain
  transfer.keys.push({ pubkey: reference, isSigner: false, isWritable: false })
  instructions.push(transfer)
  return instructions
}

export async function buildPayment(connection: Connection, payer: PublicKey, request: PaymentRequest) {
  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await connection.getLatestBlockhashAndContext()

  const message = new TransactionMessage({
    payerKey: payer,
    recentBlockhash: latestBlockhash.blockhash,
    instructions: paymentInstructions(payer, request),
  }).compileToLegacyMessage()

  return { transaction: new VersionedTransaction(message), latestBlockhash, minContextSlot }
}

/** How many units of the requested token the merchant gained in this transaction. */
export function receivedUnits(tx: ParsedTransactionWithMeta, request: PaymentRequest): bigint {
  const meta = tx.meta
  if (!meta || meta.err) return 0n
  const owner = request.recipient.toBase58()
  const { mint } = request.token

  if (mint) {
    const total = (balances: typeof meta.preTokenBalances) =>
      (balances ?? [])
        .filter((b) => b.owner === owner && b.mint === mint)
        .reduce((sum, b) => sum + BigInt(b.uiTokenAmount.amount), 0n)
    return total(meta.postTokenBalances) - total(meta.preTokenBalances)
  }

  const index = tx.transaction.message.accountKeys.findIndex((k) => k.pubkey.toBase58() === owner)
  if (index < 0) return 0n
  return BigInt(meta.postBalances[index]) - BigInt(meta.preBalances[index])
}

/** Returns the signature once a confirmed transaction has paid the full amount, otherwise null. */
export async function findPayment(connection: Connection, request: PaymentRequest): Promise<string | null> {
  const signatures = await connection.getSignaturesForAddress(request.reference, { limit: 10 }, 'confirmed')
  for (const { signature, err } of signatures) {
    if (err) continue
    const tx = await connection.getParsedTransaction(signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    })
    if (tx && receivedUnits(tx, request) >= request.units) return signature
  }
  return null
}

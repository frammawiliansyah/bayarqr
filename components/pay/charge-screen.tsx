import { Keypair } from '@solana/web3.js'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useEffect, useState } from 'react'
import { ScrollView, Share, View } from 'react-native'
import QRCode from 'react-qr-code'
import { Button, SegmentedButtons, Text, TextInput } from 'react-native-paper'
import { findPayment } from '@/lib/chain'
import { useHistory } from '@/lib/history'
import {
  encodePaymentUrl,
  formatIdr,
  idrToUnits,
  PaymentRequest,
  TokenSymbol,
  TOKENS,
  unitsToDecimal,
} from '@/lib/payment'
import { fetchPrices, usePrices } from '@/lib/prices'
import { Attribution } from './attribution'

// crypto prices move, so a code is only good for a short while
const QUOTE_MS = 5 * 60_000

interface Quote {
  request: PaymentRequest
  expiresAt: number
}

export function ChargeScreen() {
  const { account, connection } = useMobileWallet()
  const owner = account?.address.toBase58() ?? ''
  const prices = usePrices()
  const history = useHistory(owner)
  const [input, setInput] = useState('')
  const [symbol, setSymbol] = useState<TokenSymbol>('SOL')
  const [quote, setQuote] = useState<Quote | null>(null)
  const [error, setError] = useState('')
  const [now, setNow] = useState(0)

  const idr = Number(input || 0)
  const price = prices.data?.idr[symbol]
  const secondsLeft = quote ? Math.max(0, Math.ceil((quote.expiresAt - now) / 1000)) : 0

  const payment = useQuery({
    queryKey: ['payment', quote?.request.reference.toBase58()],
    queryFn: () => findPayment(connection, quote!.request),
    enabled: !!quote,
    // keep looking a little after expiry in case the payer signed at the last second
    refetchInterval: (q) => (q.state.data || Date.now() > (quote?.expiresAt ?? 0) + 60_000 ? false : 3000),
  })
  const signature = quote ? payment.data : null

  useEffect(() => {
    if (!quote || signature) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [quote, signature])

  const { add } = history
  useEffect(() => {
    if (!quote || !signature) return
    const { request } = quote
    void add({
      signature,
      direction: 'received',
      idr: request.idr,
      amount: unitsToDecimal(request.units, request.token.decimals),
      token: request.token.symbol,
      at: Date.now(),
    })
  }, [add, quote, signature])

  async function createCode() {
    setError('')
    try {
      const fresh = await fetchPrices()
      const token = TOKENS[symbol]
      const request = {
        recipient: account!.address,
        reference: Keypair.generate().publicKey,
        token,
        units: idrToUnits(idr, fresh.idr[symbol], token),
        idr,
      }
      setNow(Date.now())
      setQuote({ request, expiresAt: Date.now() + QUOTE_MS })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the code')
    }
  }

  function reset() {
    setQuote(null)
    setInput('')
  }

  if (quote) {
    const { request } = quote
    const url = encodePaymentUrl(request)
    const amount = `${unitsToDecimal(request.units, request.token.decimals)} ${request.token.symbol}`
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16, alignItems: 'center' }}>
        <Text variant="displaySmall">{formatIdr(request.idr)}</Text>
        <Text variant="titleMedium">{amount}</Text>
        {signature ? (
          <>
            <Text variant="headlineMedium" style={{ color: '#1b8a3a' }}>
              PAID
            </Text>
            <Text variant="bodySmall" selectable>
              {signature}
            </Text>
          </>
        ) : secondsLeft > 0 ? (
          <>
            <View style={{ backgroundColor: 'white', padding: 16 }}>
              <QRCode value={url} size={240} />
            </View>
            <Text>
              Waiting for payment. Code expires in {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, '0')}
            </Text>
            <Button icon="share-variant" onPress={() => void Share.share({ message: url })}>
              Share payment link
            </Button>
          </>
        ) : (
          <Text>This code expired. Make a new one to use the latest price.</Text>
        )}
        <Button mode="contained" onPress={reset}>
          New sale
        </Button>
        <Attribution />
      </ScrollView>
    )
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
      <TextInput
        label="Price in Rupiah"
        mode="outlined"
        keyboardType="number-pad"
        left={<TextInput.Affix text="Rp" />}
        value={input}
        onChangeText={(text) => setInput(text.replace(/\D/g, '').slice(0, 10))}
      />
      <SegmentedButtons
        value={symbol}
        onValueChange={(value) => setSymbol(value as TokenSymbol)}
        buttons={[
          { value: 'SOL', label: 'SOL' },
          { value: 'USDC', label: 'USDC' },
        ]}
      />
      {price ? (
        <Text style={{ textAlign: 'center' }}>
          1 {symbol} = {formatIdr(price)}
          {idr > 0
            ? `\n${formatIdr(idr)} = ${unitsToDecimal(idrToUnits(idr, price, TOKENS[symbol]), TOKENS[symbol].decimals)} ${symbol}`
            : ''}
        </Text>
      ) : (
        <Text style={{ textAlign: 'center' }}>{prices.isError ? prices.error.message : 'Loading price...'}</Text>
      )}
      <Button mode="contained" disabled={!price || idr <= 0 || !account} onPress={() => void createCode()}>
        Show QR code
      </Button>
      {error ? <Text style={{ color: '#b3261e' }}>{error}</Text> : null}
      <Attribution />
    </ScrollView>
  )
}

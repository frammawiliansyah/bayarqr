import { Keypair } from '@solana/web3.js'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import QRCode from 'react-qr-code'
import { Text } from 'react-native-paper'
import { Button, Card, colors, Hero, Icon, Pill } from '@/components/ui/kit'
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
import { ellipsify } from '@/utils/ellipsify'
import { Attribution } from './attribution'
import { SuccessView } from './success-view'

// crypto prices move, so a code is only good for a short while
const QUOTE_MS = 5 * 60_000
const QUICK = [10000, 25000, 50000, 100000]
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del']

interface Quote {
  request: PaymentRequest
  expiresAt: number
}

export function ChargeScreen() {
  const { account, connection } = useMobileWallet()
  // use publicKey, not address: after a restart the cached address comes back as a plain string
  const owner = account?.publicKey.toBase58() ?? ''
  const prices = usePrices()
  const history = useHistory(owner)
  const [input, setInput] = useState('')
  const [symbol, setSymbol] = useState<TokenSymbol>('SOL')
  const [quote, setQuote] = useState<Quote | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(0)

  const idr = Number(input || 0)
  const price = prices.data?.idr[symbol]
  const secondsLeft = quote ? Math.max(0, Math.ceil((quote.expiresAt - now) / 1000)) : 0
  const converted =
    price && idr > 0
      ? `${unitsToDecimal(idrToUnits(idr, price, TOKENS[symbol]), TOKENS[symbol].decimals)} ${symbol}`
      : null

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
    setCreating(true)
    try {
      const fresh = await fetchPrices()
      const token = TOKENS[symbol]
      const request = {
        recipient: account!.publicKey,
        reference: Keypair.generate().publicKey,
        token,
        units: idrToUnits(idr, fresh.idr[symbol], token),
        idr,
      }
      setNow(Date.now())
      setQuote({ request, expiresAt: Date.now() + QUOTE_MS })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the code')
    } finally {
      setCreating(false)
    }
  }

  function press(key: string) {
    setInput((current) => {
      if (key === 'del') return current.slice(0, -1)
      const next = (current + key).replace(/^0+/, '')
      return next.length > 9 ? current : next
    })
  }

  function reset() {
    setQuote(null)
    setInput('')
  }

  if (quote && signature) {
    return (
      <SuccessView
        title="Payment received"
        request={quote.request}
        signature={signature}
        doneLabel="New sale"
        onDone={reset}
      />
    )
  }

  if (quote) {
    const { request } = quote
    const url = encodePaymentUrl(request)
    const expired = secondsLeft === 0
    return (
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
        <Hero title="Scan to pay" subtitle="Show this code to your customer" overlap={44} />
        <Card style={styles.ticket}>
          <Text style={styles.ticketAmount}>{formatIdr(request.idr)}</Text>
          <Text style={styles.ticketCrypto}>
            {unitsToDecimal(request.units, request.token.decimals)} {request.token.symbol}
          </Text>
          <View style={styles.divider} />
          {expired ? (
            <View style={styles.expired}>
              <Icon name="timer-off-outline" size={44} color={colors.muted} />
              <Text style={{ color: colors.muted, textAlign: 'center' }}>
                This code expired. Make a new one to use the latest price.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.qr}>
                <QRCode value={url} size={228} fgColor={colors.text} />
              </View>
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${(secondsLeft * 100_000) / QUOTE_MS}%` }]} />
              </View>
              <Text style={styles.waiting}>
                Waiting for payment, {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')} left
              </Text>
            </>
          )}
        </Card>
        <View style={styles.actions}>
          {expired ? null : (
            <Button
              label="Share payment link"
              icon="share-variant"
              variant="soft"
              onPress={() => void Share.share({ message: url })}
            />
          )}
          <Button label="New sale" variant={expired ? 'primary' : 'ghost'} onPress={reset} />
          <Attribution />
        </View>
      </ScrollView>
    )
  }

  return (
    <View style={styles.page}>
      <Hero
        title="New sale"
        subtitle={account ? `Paid to ${ellipsify(owner, 4)}` : 'Connect your wallet'}
        right={<Pill label="Devnet" icon="flask-outline" />}
      >
        <View style={styles.display}>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
            {formatIdr(idr)}
          </Text>
          <Text style={styles.converted}>
            {converted ??
              (price ? `1 ${symbol} = ${formatIdr(price)}` : prices.isError ? 'Price unavailable' : 'Loading price...')}
          </Text>
        </View>
        <View style={styles.tokens}>
          {(['SOL', 'USDC'] as const).map((s) => (
            <Pressable key={s} onPress={() => setSymbol(s)} style={[styles.token, s === symbol && styles.tokenOn]}>
              <Text style={[styles.tokenText, s === symbol && styles.tokenTextOn]}>{s}</Text>
            </Pressable>
          ))}
        </View>
      </Hero>

      <View style={styles.body}>
        <View style={styles.chips}>
          {QUICK.map((value) => (
            <Pressable key={value} onPress={() => setInput(String(value))} style={styles.chip}>
              <Text style={styles.chipText}>{value / 1000}rb</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.keypad}>
          {KEYS.map((key) => (
            <Pressable
              key={key}
              accessibilityLabel={key === 'del' ? 'Delete' : `Key ${key}`}
              onPress={() => press(key)}
              onLongPress={key === 'del' ? () => setInput('') : undefined}
              android_ripple={{ color: colors.brandSoft }}
              style={styles.key}
            >
              {key === 'del' ? <Icon name="backspace-outline" size={26} /> : <Text style={styles.keyText}>{key}</Text>}
            </Pressable>
          ))}
        </View>
        {error ? <Text style={{ color: colors.danger, textAlign: 'center' }}>{error}</Text> : null}
        <Button
          label="Show QR code"
          icon="qrcode"
          loading={creating}
          disabled={!price || idr <= 0 || !account}
          onPress={() => void createCode()}
        />
        <Attribution />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  display: { alignItems: 'center', gap: 2 },
  amount: { color: '#fff', fontSize: 48, lineHeight: 58, fontWeight: '800' },
  converted: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  tokens: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 99,
    padding: 4,
  },
  token: { paddingHorizontal: 28, paddingVertical: 8, borderRadius: 99 },
  tokenOn: { backgroundColor: '#fff' },
  tokenText: { color: '#fff', fontWeight: '700' },
  tokenTextOn: { color: colors.brandDark },
  body: { flex: 1, paddingHorizontal: 20, paddingVertical: 14, gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, alignItems: 'center', backgroundColor: colors.brandSoft, borderRadius: 12, paddingVertical: 9 },
  chipText: { color: colors.brand, fontWeight: '700' },
  keypad: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'space-between' },
  key: { width: '33.33%', height: '25%', alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  keyText: { fontSize: 28, lineHeight: 34, fontWeight: '600', color: colors.text },
  ticket: { marginTop: -44, marginHorizontal: 20, alignItems: 'center' },
  ticketAmount: { fontSize: 36, lineHeight: 44, fontWeight: '800', color: colors.text },
  ticketCrypto: { color: colors.muted, fontWeight: '600' },
  divider: { alignSelf: 'stretch', borderTopWidth: 2, borderColor: colors.line, borderStyle: 'dashed' },
  qr: { backgroundColor: '#fff', padding: 10 },
  track: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  bar: { height: 6, backgroundColor: colors.brand },
  waiting: { color: colors.muted },
  expired: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  actions: { padding: 20, gap: 8 },
})

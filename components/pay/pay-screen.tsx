import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useIsFocused } from 'expo-router/react-navigation'
import { useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native'
import { Text, TextInput } from 'react-native-paper'
import { Button, Card, colors, Hero, Icon, Row } from '@/components/ui/kit'
import { buildPayment } from '@/lib/chain'
import { useHistory } from '@/lib/history'
import { formatIdr, parsePaymentUrl, PaymentRequest, priceGap, unitsToDecimal } from '@/lib/payment'
import { usePrices } from '@/lib/prices'
import { ellipsify } from '@/utils/ellipsify'
import { Attribution } from './attribution'
import { SuccessView } from './success-view'

// more than this between the Rupiah label and the market value gets a warning
const MAX_GAP = 0.03

// wallet errors arrive as Java class names, which mean nothing to a buyer
function explain(error: Error) {
  if (/cancel|declined/i.test(error.message)) {
    return 'The wallet did not approve the payment. Open your wallet and try again.'
  }
  if (/insufficient|debit an account|0x1\b/i.test(error.message)) {
    return 'Not enough balance in this wallet.'
  }
  return error.message
}

export function PayScreen() {
  const { account, connection, signAndSendTransactions } = useMobileWallet()
  const [permission, requestPermission] = useCameraPermissions()
  const focused = useIsFocused()
  const prices = usePrices()
  const history = useHistory(account?.publicKey.toBase58() ?? '')
  const [request, setRequest] = useState<PaymentRequest | null>(null)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')

  const pay = useMutation({
    mutationFn: async (target: PaymentRequest) => {
      const { transaction, latestBlockhash, minContextSlot } = await buildPayment(
        connection,
        account!.publicKey,
        target,
      )
      const signature = await signAndSendTransactions(transaction, minContextSlot)
      const result = await connection.confirmTransaction({ signature, ...latestBlockhash }, 'confirmed')
      if (result.value.err) throw new Error('The network rejected this payment')
      await history.add({
        signature,
        direction: 'paid',
        idr: target.idr,
        amount: unitsToDecimal(target.units, target.token.decimals),
        token: target.token.symbol,
        at: Date.now(),
      })
      return signature
    },
  })

  function read(text: string) {
    try {
      setRequest(parsePaymentUrl(text))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read this code')
    }
  }

  function reset() {
    setRequest(null)
    setLink('')
    setError('')
    pay.reset()
  }

  if (request && pay.data) {
    return <SuccessView title="Payment sent" request={request} signature={pay.data} doneLabel="Done" onDone={reset} />
  }

  if (request) {
    const price = prices.data?.idr[request.token.symbol]
    const gap = price ? priceGap(request, price) : null
    const suspicious = gap !== null && Math.abs(gap) > MAX_GAP
    const tone = suspicious ? colors.danger : colors.success
    return (
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
        <Hero title="Confirm payment" subtitle="Check before you sign" overlap={44} />
        <View style={styles.content}>
          <Card style={{ marginTop: -44 }}>
            <Text style={styles.label}>You are paying</Text>
            <Text style={styles.amount}>{formatIdr(request.idr)}</Text>
            <View style={styles.divider} />
            <Row
              label="You send"
              value={`${unitsToDecimal(request.units, request.token.decimals)} ${request.token.symbol}`}
            />
            <Row label="To" value={ellipsify(request.recipient.toBase58(), 6)} />
          </Card>

          {gap !== null && price ? (
            <View style={[styles.banner, { backgroundColor: suspicious ? colors.dangerSoft : colors.successSoft }]}>
              <Icon name={suspicious ? 'alert' : 'shield-check'} size={26} color={tone} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bannerTitle, { color: tone }]}>
                  {suspicious ? 'Price does not match' : 'Price verified'}
                </Text>
                <Text style={{ color: colors.text }}>
                  {suspicious
                    ? `At today's price you would send ${formatIdr(request.idr * (1 + gap))}, not ${formatIdr(request.idr)}.`
                    : 'The amount matches the current market price.'}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.label}>Checking the price...</Text>
          )}

          {pay.isError ? <Text style={styles.error}>{explain(pay.error)}</Text> : null}
          <Button
            label={suspicious ? 'Pay anyway' : 'Pay with wallet'}
            icon="wallet"
            variant={suspicious ? 'danger' : 'primary'}
            loading={pay.isPending}
            disabled={!account || gap === null}
            onPress={() => pay.mutate(request)}
          />
          <Button label="Cancel" variant="ghost" disabled={pay.isPending} onPress={reset} />
          <Attribution />
        </View>
      </ScrollView>
    )
  }

  return (
    <KeyboardAvoidingView style={styles.page} behavior="padding">
      <Hero title="Pay" subtitle="Point your camera at the seller's code" />
      <View style={[styles.content, { flex: 1, paddingTop: 16 }]}>
        <View style={styles.scanner}>
          {permission?.granted ? (
            <>
              {focused ? (
                <CameraView
                  style={StyleSheet.absoluteFill}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={({ data }) => read(data)}
                />
              ) : null}
              <View style={styles.frame} pointerEvents="none">
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>
            </>
          ) : (
            <View style={styles.permission}>
              <Icon name="qrcode-scan" size={64} color="#fff" />
              <Text style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center' }}>
                The camera is only used to read payment codes.
              </Text>
              <Button label="Allow camera" icon="camera" variant="light" onPress={() => void requestPermission()} />
            </View>
          )}
        </View>
        <Card>
          <TextInput
            label="Or paste a payment link"
            mode="outlined"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            outlineStyle={{ borderRadius: 14 }}
          />
          <Button label="Open link" variant="soft" disabled={!link} onPress={() => read(link)} />
        </Card>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </KeyboardAvoidingView>
  )
}

const CORNER = 4

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 16, gap: 14 },
  label: { color: colors.muted, textAlign: 'center' },
  amount: { fontSize: 40, lineHeight: 48, fontWeight: '800', color: colors.text, textAlign: 'center' },
  divider: { borderTopWidth: 2, borderColor: colors.line, borderStyle: 'dashed' },
  banner: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 20, alignItems: 'center' },
  bannerTitle: { fontWeight: '800', fontSize: 15 },
  error: { color: colors.danger, textAlign: 'center' },
  scanner: {
    flex: 1,
    minHeight: 200,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#1B1636',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permission: { alignItems: 'center', gap: 16, padding: 32 },
  frame: { width: 220, height: 220 },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: '#fff' },
  topLeft: { top: 0, left: 0, borderTopWidth: CORNER, borderLeftWidth: CORNER, borderTopLeftRadius: 18 },
  topRight: { top: 0, right: 0, borderTopWidth: CORNER, borderRightWidth: CORNER, borderTopRightRadius: 18 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: CORNER, borderLeftWidth: CORNER, borderBottomLeftRadius: 18 },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER,
    borderRightWidth: CORNER,
    borderBottomRightRadius: 18,
  },
})

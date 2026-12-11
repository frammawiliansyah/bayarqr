import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useIsFocused } from 'expo-router/react-navigation'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Button, Card, Text, TextInput } from 'react-native-paper'
import { buildPayment } from '@/lib/chain'
import { useHistory } from '@/lib/history'
import { formatIdr, parsePaymentUrl, PaymentRequest, priceGap, unitsToDecimal } from '@/lib/payment'
import { usePrices } from '@/lib/prices'
import { Attribution } from './attribution'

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
  const history = useHistory(account?.address.toBase58() ?? '')
  const [request, setRequest] = useState<PaymentRequest | null>(null)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')

  const pay = useMutation({
    mutationFn: async (target: PaymentRequest) => {
      const { transaction, latestBlockhash, minContextSlot } = await buildPayment(connection, account!.address, target)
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

  if (request) {
    const price = prices.data?.idr[request.token.symbol]
    const gap = price ? priceGap(request, price) : null
    const suspicious = gap !== null && Math.abs(gap) > MAX_GAP
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Text variant="displaySmall" style={{ textAlign: 'center' }}>
          {formatIdr(request.idr)}
        </Text>
        <Text variant="titleMedium" style={{ textAlign: 'center' }}>
          You send {unitsToDecimal(request.units, request.token.decimals)} {request.token.symbol}
        </Text>
        <Text variant="bodySmall" selectable style={{ textAlign: 'center' }}>
          To {request.recipient.toBase58()}
        </Text>
        {gap !== null && price ? (
          <Card style={{ backgroundColor: suspicious ? '#fde7e7' : '#e5f4e9' }}>
            <Card.Content>
              <Text style={{ color: '#1c1b1f' }}>
                {suspicious
                  ? `Check this. At today's price you would send ${formatIdr(request.idr * (1 + gap))}, not ${formatIdr(request.idr)}.`
                  : 'Amount matches the current market price.'}
              </Text>
            </Card.Content>
          </Card>
        ) : (
          <Text style={{ textAlign: 'center' }}>Checking the price...</Text>
        )}
        {pay.data ? (
          <>
            <Text variant="headlineMedium" style={{ textAlign: 'center', color: '#1b8a3a' }}>
              PAID
            </Text>
            <Text variant="bodySmall" selectable>
              {pay.data}
            </Text>
          </>
        ) : (
          <Button
            mode="contained"
            buttonColor={suspicious ? '#b3261e' : undefined}
            loading={pay.isPending}
            disabled={pay.isPending || !account || gap === null}
            onPress={() => pay.mutate(request)}
          >
            {suspicious ? 'Pay anyway' : 'Pay with wallet'}
          </Button>
        )}
        {pay.isError ? <Text style={{ color: '#b3261e', textAlign: 'center' }}>{explain(pay.error)}</Text> : null}
        <Button disabled={pay.isPending} onPress={reset}>
          {pay.data ? 'Done' : 'Cancel'}
        </Button>
        <Attribution />
      </ScrollView>
    )
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
      {permission?.granted ? (
        <View style={{ height: 320, borderRadius: 16, overflow: 'hidden' }}>
          {focused ? (
            <CameraView
              style={{ flex: 1 }}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => read(data)}
            />
          ) : null}
        </View>
      ) : (
        <Button mode="contained" icon="camera" onPress={() => void requestPermission()}>
          Allow camera to scan
        </Button>
      )}
      <TextInput
        label="Or paste a payment link"
        mode="outlined"
        value={link}
        onChangeText={setLink}
        autoCapitalize="none"
      />
      <Button disabled={!link} onPress={() => read(link)}>
        Open link
      </Button>
      {error ? <Text style={{ color: '#b3261e', textAlign: 'center' }}>{error}</Text> : null}
    </ScrollView>
  )
}

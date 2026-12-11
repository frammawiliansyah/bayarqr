import { useIsFocused } from 'expo-router/react-navigation'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Animated, Linking, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCluster } from '@/components/cluster/cluster-provider'
import { Button, Card, colors, Icon, Row } from '@/components/ui/kit'
import { formatIdr, PaymentRequest, unitsToDecimal } from '@/lib/payment'
import { ellipsify } from '@/utils/ellipsify'
import { Attribution } from './attribution'

export function SuccessView({
  title,
  request,
  signature,
  doneLabel,
  onDone,
}: {
  title: string
  request: PaymentRequest
  signature: string
  doneLabel: string
  onDone: () => void
}) {
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const { getExplorerUrl } = useCluster()
  const [pop] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start()
  }, [pop])

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + 40 }]}
    >
      {focused ? <StatusBar style="dark" /> : null}
      <Animated.View style={[styles.halo, { transform: [{ scale: pop }] }]}>
        <View style={styles.check}>
          <Icon name="check-bold" size={52} color="#fff" />
        </View>
      </Animated.View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.amount}>{formatIdr(request.idr)}</Text>
      <Card style={{ alignSelf: 'stretch' }}>
        <Row
          label="Amount"
          value={`${unitsToDecimal(request.units, request.token.decimals)} ${request.token.symbol}`}
        />
        <Row label="To" value={ellipsify(request.recipient.toBase58(), 6)} />
        <Row label="Transaction" value={ellipsify(signature, 6)} />
        <Row label="Network" value="Solana Devnet" />
      </Card>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        <Button label={doneLabel} onPress={onDone} />
        <Button
          label="View on explorer"
          icon="open-in-new"
          variant="soft"
          onPress={() => void Linking.openURL(getExplorerUrl(`tx/${signature}`))}
        />
      </View>
      <Attribution />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { alignItems: 'center', padding: 24, gap: 16 },
  halo: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.success },
  amount: { fontSize: 40, lineHeight: 48, fontWeight: '800', color: colors.text },
})

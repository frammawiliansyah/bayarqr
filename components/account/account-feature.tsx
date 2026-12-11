import Clipboard from '@react-native-clipboard/clipboard'
import { PublicKey } from '@solana/web3.js'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useGetBalance, useGetBalanceInvalidate } from '@/components/account/use-get-balance'
import { useGetTokenAccounts, useGetTokenAccountsInvalidate } from '@/components/account/use-get-token-accounts'
import { Attribution } from '@/components/pay/attribution'
import { Button, Card, colors, Hero, Icon, IconName, Pill } from '@/components/ui/kit'
import { formatIdr, TOKENS } from '@/lib/payment'
import { usePrices } from '@/lib/prices'
import { ellipsify } from '@/utils/ellipsify'

export function AccountFeature() {
  const { account, disconnect } = useMobileWallet()
  const router = useRouter()
  const address = account?.publicKey as PublicKey
  const balance = useGetBalance({ address })
  const tokens = useGetTokenAccounts({ address })
  const prices = usePrices()
  const invalidateBalance = useGetBalanceInvalidate({ address })
  const invalidateTokens = useGetTokenAccountsInvalidate({ address })
  const [refreshing, setRefreshing] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!account) return null

  // undefined means "not loaded", which must never look like a zero balance
  const sol = balance.data === undefined ? undefined : balance.data / 1e9
  const usdc = tokens.data
    ?.filter((t) => t.account.data.parsed.info.mint === TOKENS.USDC.mint)
    .reduce((sum, t) => sum + Number(t.account.data.parsed.info.tokenAmount.uiAmount), 0)
  const value =
    sol !== undefined && usdc !== undefined && prices.data
      ? sol * prices.data.idr.SOL + usdc * prices.data.idr.USDC
      : undefined

  async function refresh() {
    setRefreshing(true)
    await Promise.all([invalidateBalance(), invalidateTokens()])
    setRefreshing(false)
  }

  const assets = [
    { symbol: 'SOL', name: 'Solana', amount: sol, price: prices.data?.idr.SOL, icon: 'alpha-s-circle' as IconName },
    { symbol: 'USDC', name: 'USD Coin', amount: usdc, price: prices.data?.idr.USDC, icon: 'currency-usd' as IconName },
  ]

  return (
    <ScrollView
      style={styles.page}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
    >
      <Hero title="Wallet" right={<Pill label="Devnet" icon="flask-outline" />} overlap={36}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text style={styles.heroLabel}>Total balance</Text>
          <Text style={styles.total}>{value === undefined ? '...' : formatIdr(value)}</Text>
          <Pressable
            onPress={() => {
              Clipboard.setString(address.toBase58())
              setCopied(true)
            }}
          >
            <Pill label={copied ? 'Address copied' : ellipsify(address.toBase58(), 6)} icon="content-copy" />
          </Pressable>
        </View>
      </Hero>
      <View style={styles.content}>
        <Card style={styles.actions}>
          <Button
            label="Send"
            icon="arrow-top-right"
            style={{ flex: 1 }}
            onPress={() => router.navigate('/(tabs)/account/send')}
          />
          <Button
            label="Receive"
            icon="arrow-bottom-left"
            variant="soft"
            style={{ flex: 1 }}
            onPress={() => router.navigate('/(tabs)/account/receive')}
          />
        </Card>
        <Text style={styles.section}>Assets</Text>
        {assets.map((a) => (
          <Card key={a.symbol} style={styles.asset}>
            <View style={styles.badge}>
              <Icon name={a.icon} size={26} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.assetName}>{a.name}</Text>
              <Text style={styles.assetSub}>
                {a.amount === undefined ? 'Loading...' : `${Number(a.amount.toFixed(4))} ${a.symbol}`}
              </Text>
            </View>
            <Text style={styles.assetName}>
              {a.amount === undefined || !a.price ? '...' : formatIdr(a.amount * a.price)}
            </Text>
          </Card>
        ))}
        {balance.isError || tokens.isError ? (
          <Text style={{ color: colors.danger, textAlign: 'center' }}>Could not load balance. Pull to retry.</Text>
        ) : null}
        <Button label="Disconnect wallet" icon="logout" variant="ghost" onPress={() => void disconnect()} />
        <Attribution />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  heroLabel: { color: 'rgba(255,255,255,0.75)' },
  total: { color: '#fff', fontSize: 38, lineHeight: 46, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  actions: { flexDirection: 'row', marginTop: -36, padding: 14 },
  section: { fontWeight: '800', fontSize: 16, color: colors.text, marginTop: 4 },
  asset: { flexDirection: 'row', alignItems: 'center', padding: 14, elevation: 1 },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetName: { fontWeight: '800', color: colors.text },
  assetSub: { color: colors.muted, fontSize: 12 },
})

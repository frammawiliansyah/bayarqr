import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useCluster } from '@/components/cluster/cluster-provider'
import { Card, colors, EmptyState, Hero, Icon } from '@/components/ui/kit'
import { Receipt, useHistory } from '@/lib/history'
import { formatIdr } from '@/lib/payment'

const total = (receipts: Receipt[], direction: Receipt['direction']) =>
  receipts.filter((r) => r.direction === direction).reduce((sum, r) => sum + r.idr, 0)

export function HistoryScreen() {
  const { account } = useMobileWallet()
  const { getExplorerUrl } = useCluster()
  const { receipts } = useHistory(account?.publicKey.toBase58() ?? '')

  return (
    <View style={styles.page}>
      <Hero title="History" subtitle="Saved on this phone">
        <View style={styles.totals}>
          {(['received', 'paid'] as const).map((direction) => (
            <View key={direction} style={styles.total}>
              <Text style={styles.totalLabel}>{direction === 'received' ? 'Received' : 'Paid'}</Text>
              <Text style={styles.totalValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatIdr(total(receipts, direction))}
              </Text>
            </View>
          ))}
        </View>
      </Hero>
      <ScrollView contentContainerStyle={styles.list}>
        {receipts.length === 0 ? (
          <EmptyState icon="receipt" title="No payments yet" body="Sales and payments will show up here." />
        ) : (
          receipts.map((r) => {
            const incoming = r.direction === 'received'
            return (
              <Pressable
                key={r.direction + r.signature}
                onPress={() => void Linking.openURL(getExplorerUrl(`tx/${r.signature}`))}
              >
                <Card style={styles.item}>
                  <View style={[styles.badge, { backgroundColor: incoming ? colors.successSoft : colors.brandSoft }]}>
                    <Icon
                      name={incoming ? 'arrow-bottom-left' : 'arrow-top-right'}
                      color={incoming ? colors.success : colors.brand}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{incoming ? 'Sale' : 'Payment'}</Text>
                    <Text style={styles.itemSub}>
                      {new Date(r.at).toLocaleString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.itemTitle, incoming && { color: colors.success }]}>
                      {incoming ? '+' : '-'}
                      {formatIdr(r.idr)}
                    </Text>
                    <Text style={styles.itemSub}>
                      {Number(r.amount).toFixed(4)} {r.token}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            )
          })
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  totals: { flexDirection: 'row', gap: 12 },
  total: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 18, padding: 14 },
  totalLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  totalValue: { color: '#fff', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  list: { padding: 20, gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14, elevation: 1 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontWeight: '800', color: colors.text, fontSize: 15 },
  itemSub: { color: colors.muted, fontSize: 12 },
})

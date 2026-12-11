import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { Linking, ScrollView } from 'react-native'
import { List, Text } from 'react-native-paper'
import { useCluster } from '@/components/cluster/cluster-provider'
import { useHistory } from '@/lib/history'
import { formatIdr } from '@/lib/payment'

export function HistoryScreen() {
  const { account } = useMobileWallet()
  const { getExplorerUrl } = useCluster()
  const { receipts } = useHistory(account?.address.toBase58() ?? '')

  if (!receipts.length) {
    return <Text style={{ padding: 24, textAlign: 'center' }}>No payments yet.</Text>
  }

  return (
    <ScrollView>
      {receipts.map((r) => (
        <List.Item
          key={r.direction + r.signature}
          title={`${r.direction === 'received' ? '+' : '-'} ${formatIdr(r.idr)}`}
          description={`${r.amount} ${r.token}, ${new Date(r.at).toLocaleString()}`}
          left={(props) => <List.Icon {...props} icon={r.direction === 'received' ? 'arrow-down' : 'arrow-up'} />}
          onPress={() => void Linking.openURL(getExplorerUrl(`tx/${r.signature}`))}
        />
      ))}
    </ScrollView>
  )
}

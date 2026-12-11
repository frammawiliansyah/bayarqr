import Clipboard from '@react-native-clipboard/clipboard'
import { PublicKey } from '@solana/web3.js'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import QRCode from 'react-qr-code'
import { Button, Card, colors } from '@/components/ui/kit'

export function AccountFeatureReceive({ address }: { address: PublicKey }) {
  const [copied, setCopied] = useState(false)
  return (
    <View style={{ gap: 14 }}>
      <Card style={{ alignItems: 'center', gap: 18, paddingVertical: 28 }}>
        <Text style={styles.title}>Your wallet address</Text>
        <QRCode value={address.toBase58()} size={220} fgColor={colors.text} />
        <Text selectable style={styles.address}>
          {address.toBase58()}
        </Text>
      </Card>
      <Button
        label={copied ? 'Copied' : 'Copy address'}
        icon={copied ? 'check' : 'content-copy'}
        onPress={() => {
          Clipboard.setString(address.toBase58())
          setCopied(true)
        }}
      />
      <Text style={styles.note}>Only send Solana devnet assets to this address.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  title: { fontWeight: '800', fontSize: 16, color: colors.text },
  address: { textAlign: 'center', color: colors.muted, lineHeight: 20 },
  note: { textAlign: 'center', color: colors.muted, fontSize: 12 },
})

import { PublicKey } from '@solana/web3.js'
import { useState } from 'react'
import { View } from 'react-native'
import { Text, TextInput } from 'react-native-paper'
import { useTransferSol } from '@/components/account/use-transfer-sol'
import { Button, Card, colors } from '@/components/ui/kit'

function parseAddress(text: string) {
  try {
    return new PublicKey(text.trim())
  } catch {
    return null
  }
}

export function AccountFeatureSend({ address }: { address: PublicKey }) {
  const transferSol = useTransferSol({ address })
  const [destination, setDestination] = useState('')
  const [amount, setAmount] = useState('')
  const to = parseAddress(destination)
  const sol = Number(amount.replace(',', '.'))

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <TextInput
          label="Amount (SOL)"
          mode="outlined"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          outlineStyle={{ borderRadius: 14 }}
        />
        <TextInput
          label="Destination address"
          mode="outlined"
          value={destination}
          onChangeText={setDestination}
          autoCapitalize="none"
          autoCorrect={false}
          outlineStyle={{ borderRadius: 14 }}
        />
        {destination && !to ? <Text style={{ color: colors.danger }}>That is not a Solana address.</Text> : null}
      </Card>
      <Button
        label="Send SOL"
        icon="arrow-top-right"
        loading={transferSol.isPending}
        disabled={!to || !(sol > 0)}
        onPress={() => transferSol.mutate({ amount: sol, destination: to! })}
      />
      {transferSol.isSuccess ? (
        <Text style={{ color: colors.success, textAlign: 'center' }}>Sent.</Text>
      ) : transferSol.isError ? (
        <Text style={{ color: colors.danger, textAlign: 'center' }}>{transferSol.error.message}</Text>
      ) : null}
    </View>
  )
}

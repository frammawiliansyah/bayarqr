import { Linking } from 'react-native'
import { Text } from 'react-native-paper'

export function Attribution() {
  return (
    <Text
      variant="bodySmall"
      style={{ textAlign: 'center', opacity: 0.7 }}
      onPress={() => void Linking.openURL('https://www.coingecko.com?utm_source=bayarqr&utm_medium=referral')}
    >
      Price data by CoinGecko
    </Text>
  )
}

import { Linking } from 'react-native'
import { Text } from 'react-native-paper'
import { colors } from '@/components/ui/kit'

export function Attribution({ color = colors.muted }: { color?: string }) {
  return (
    <Text
      style={{ textAlign: 'center', color, fontSize: 12 }}
      onPress={() => void Linking.openURL('https://www.coingecko.com?utm_source=bayarqr&utm_medium=referral')}
    >
      Price data by CoinGecko
    </Text>
  )
}

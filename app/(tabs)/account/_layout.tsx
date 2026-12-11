import { WalletUiDropdown } from '@/components/solana/wallet-ui-dropdown'
import { Stack } from 'expo-router'
import React from 'react'

export default function Layout() {
  return (
    <Stack screenOptions={{ headerTitle: 'Wallet', headerRight: () => <WalletUiDropdown /> }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="send" options={{ headerTitle: 'Send', headerRight: () => null }} />
      <Stack.Screen name="receive" options={{ headerTitle: 'Receive', headerRight: () => null }} />
    </Stack>
  )
}

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { Tabs } from 'expo-router'
import React, { ComponentProps } from 'react'

const icon = (name: ComponentProps<typeof MaterialCommunityIcons>['name']) =>
  function TabIcon({ color }: { color: unknown }) {
    return <MaterialCommunityIcons size={26} name={name} color={color as string} />
  }

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="charge" options={{ title: 'Cashier', tabBarIcon: icon('qrcode') }} />
      <Tabs.Screen name="pay" options={{ title: 'Pay', tabBarIcon: icon('qrcode-scan') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('history') }} />
      <Tabs.Screen name="account" options={{ title: 'Wallet', headerShown: false, tabBarIcon: icon('wallet') }} />
    </Tabs>
  )
}

import { Tabs } from 'expo-router'
import React from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, Icon, IconName } from '@/components/ui/kit'

const icon = (name: IconName) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View
        style={{
          width: 56,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? colors.brandSoft : 'transparent',
        }}
      >
        <Icon size={22} name={name} color={focused ? colors.brand : colors.muted} />
      </View>
    )
  }

export default function TabLayout() {
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 64 + insets.bottom,
          paddingTop: 6,
        },
        tabBarIconStyle: { width: 56, height: 30 },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="charge" options={{ title: 'Cashier', tabBarIcon: icon('calculator-variant') }} />
      <Tabs.Screen name="pay" options={{ title: 'Pay', tabBarIcon: icon('qrcode-scan') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('history') }} />
      <Tabs.Screen name="account" options={{ title: 'Wallet', tabBarIcon: icon('wallet') }} />
    </Tabs>
  )
}

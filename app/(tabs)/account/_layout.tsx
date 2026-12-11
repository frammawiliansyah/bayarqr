import { Stack } from 'expo-router'
import React from 'react'
import { colors } from '@/components/ui/kit'

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.brand },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="send" options={{ title: 'Send' }} />
      <Stack.Screen name="receive" options={{ title: 'Receive' }} />
    </Stack>
  )
}

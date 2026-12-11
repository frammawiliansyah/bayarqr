import { Image } from 'expo-image'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppErrorSnackbar, useErrorSnackbar } from '@/components/app-error-snackbar'
import { useAuth } from '@/components/auth/auth-provider'
import { Button, gradient, Icon, IconName } from '@/components/ui/kit'

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'cash-multiple', title: 'Price in Rupiah', body: 'Type the price you already know' },
  { icon: 'qrcode-scan', title: 'One scan to pay', body: 'Customers pay with SOL or USDC' },
  { icon: 'shield-check', title: 'Checked before signing', body: 'Overpriced codes get flagged' },
]

export default function SignIn() {
  const { signIn } = useAuth()
  const insets = useSafeAreaInsets()
  const { dismiss, message, showError } = useErrorSnackbar()
  const [isSigningIn, setIsSigningIn] = useState(false)

  // Sign-in goes through the wallet, which can decline or fail the request.
  async function handleSignIn() {
    if (isSigningIn) {
      return
    }
    setIsSigningIn(true)
    try {
      await signIn()
      // We only get here when sign-in succeeded, so it is safe to navigate.
      router.replace('/')
    } catch (error) {
      showError('Could not sign in', error)
    } finally {
      setIsSigningIn(false)
    }
  }

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.page, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 20 }]}
    >
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Image source={require('../assets/images/icon.png')} style={{ width: 96, height: 96, borderRadius: 24 }} />
        </View>
        <Text style={styles.name}>BayarQR</Text>
        <Text style={styles.tagline}>Price in Rupiah, get paid on Solana</Text>
      </View>
      <View style={{ gap: 12 }}>
        {FEATURES.map((f) => (
          <View key={f.title} style={styles.feature}>
            <View style={styles.featureIcon}>
              <Icon name={f.icon} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureBody}>{f.body}</Text>
            </View>
          </View>
        ))}
      </View>
      <Button
        label={isSigningIn ? 'Connecting...' : 'Connect wallet'}
        icon="wallet"
        variant="light"
        loading={isSigningIn}
        onPress={() => void handleSignIn()}
      />
      <AppErrorSnackbar message={message} onDismiss={dismiss} />
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between' },
  brand: { alignItems: 'center', gap: 10 },
  logo: { padding: 10, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.16)' },
  name: { color: '#fff', fontSize: 40, lineHeight: 48, fontWeight: '800' },
  tagline: { color: 'rgba(255,255,255,0.8)', fontSize: 16 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    padding: 14,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  featureBody: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
})

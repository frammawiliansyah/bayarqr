import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { LinearGradient } from 'expo-linear-gradient'
import { ComponentProps, PropsWithChildren, ReactNode } from 'react'
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native'
import { ActivityIndicator, Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export const colors = {
  brand: '#5B3FD6',
  brandDark: '#2E1A87',
  brandSoft: '#EEEAFD',
  background: '#F6F5FB',
  surface: '#FFFFFF',
  text: '#16132B',
  muted: '#77738F',
  line: '#ECEAF4',
  success: '#12996B',
  successSoft: '#E4F6EF',
  danger: '#D6334A',
  dangerSoft: '#FDEBEE',
}

export const gradient = ['#7457F0', '#4A2BBF', '#2E1A87'] as const

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name']

export function Icon({ name, size = 22, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />
}

/** Purple header that every main screen starts with. Content below can overlap it. */
export function Hero({
  title,
  subtitle,
  right,
  children,
  overlap = 0,
}: PropsWithChildren<{ title: string; subtitle?: string; right?: ReactNode; overlap?: number }>) {
  const insets = useSafeAreaInsets()
  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, { paddingTop: insets.top + 14, paddingBottom: 20 + overlap }]}
    >
      <View style={styles.heroRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>{title}</Text>
          {subtitle ? <Text style={styles.heroSubtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </LinearGradient>
  )
}

export function Pill({ label, icon }: { label: string; icon?: IconName }) {
  return (
    <View style={styles.pill}>
      {icon ? <Icon name={icon} size={14} color="#fff" /> : null}
      <Text style={styles.pillText}>{label}</Text>
    </View>
  )
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  loading,
  style,
}: {
  label: string
  onPress: () => void
  icon?: IconName
  variant?: 'primary' | 'soft' | 'ghost' | 'danger' | 'light'
  disabled?: boolean
  loading?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const look = {
    primary: { bg: colors.brand, fg: '#fff' },
    soft: { bg: colors.brandSoft, fg: colors.brand },
    ghost: { bg: 'transparent', fg: colors.muted },
    danger: { bg: colors.danger, fg: '#fff' },
    light: { bg: '#fff', fg: colors.brandDark },
  }[variant]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} size={20} />
      ) : icon ? (
        <Icon name={icon} size={20} color={look.fg} />
      ) : null}
      <Text style={[styles.buttonText, { color: look.fg }]}>{label}</Text>
    </Pressable>
  )
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={{ color: colors.muted }}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={34} color={colors.brand} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { color: '#fff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  heroSubtitle: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    elevation: 3,
    shadowColor: '#2E1A87',
  },
  button: {
    minHeight: 54,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  rowValue: { color: colors.text, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  empty: { alignItems: 'center', padding: 32, gap: 10 },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  emptyBody: { textAlign: 'center', color: colors.muted, lineHeight: 20 },
})

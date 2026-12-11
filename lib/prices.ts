import { useQuery } from '@tanstack/react-query'
import type { TokenSymbol } from './payment'

const API = process.env.EXPO_PUBLIC_PRICE_API ?? 'https://bayarqr-api.framma.id'

export interface Prices {
  idr: Record<TokenSymbol, number>
  updatedAt: number
}

export async function fetchPrices(): Promise<Prices> {
  const res = await fetch(`${API}/prices`)
  if (!res.ok) throw new Error('Could not load the price. Try again.')
  return res.json()
}

export function usePrices() {
  return useQuery({ queryKey: ['prices'], queryFn: fetchPrices, refetchInterval: 30_000 })
}

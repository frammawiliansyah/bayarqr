import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

export interface Receipt {
  signature: string
  direction: 'received' | 'paid'
  idr: number
  amount: string
  token: string
  at: number
}

const KEY = 'receipts'

async function load(owner: string): Promise<Receipt[]> {
  const stored = await AsyncStorage.getItem(`${KEY}:${owner}`)
  return stored ? JSON.parse(stored) : []
}

export function useHistory(owner: string) {
  const client = useQueryClient()
  const query = useQuery({ queryKey: [KEY, owner], queryFn: () => load(owner) })

  const add = useCallback(
    async (receipt: Receipt) => {
      const list = await load(owner)
      if (list.some((r) => r.signature === receipt.signature && r.direction === receipt.direction)) return
      await AsyncStorage.setItem(`${KEY}:${owner}`, JSON.stringify([receipt, ...list].slice(0, 100)))
      await client.invalidateQueries({ queryKey: [KEY, owner] })
    },
    [client, owner],
  )

  return { receipts: query.data ?? [], add }
}

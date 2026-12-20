// Small price proxy so the CoinGecko key never ships inside the APK.
import { createServer } from 'node:http'

const KEY = process.env.COINGECKO_API_KEY
const PORT = Number(process.env.PORT ?? 8787)
const CACHE_MS = 30_000
const URL_PRICES =
  'https://pro-api.coingecko.com/api/v3/simple/price?ids=solana,usd-coin&vs_currencies=idr&include_last_updated_at=true'

if (!KEY) {
  console.error('COINGECKO_API_KEY is not set')
  process.exit(1)
}

let cache = null
let pending = null

async function loadPrices() {
  const res = await fetch(URL_PRICES, { headers: { 'x-cg-pro-api-key': KEY }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`CoinGecko answered ${res.status}`)
  const data = await res.json()
  const SOL = data.solana?.idr
  const USDC = data['usd-coin']?.idr
  if (!(SOL > 0) || !(USDC > 0)) throw new Error('CoinGecko sent no price')
  return { idr: { SOL, USDC }, updatedAt: data.solana.last_updated_at * 1000, fetchedAt: Date.now() }
}

async function getPrices() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_MS) return cache
  // many phones asking at once share one upstream call
  pending ??= loadPrices().finally(() => (pending = null))
  cache = await pending
  return cache
}

export const server = createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
    res.end(JSON.stringify(body))
  }
  if (req.method !== 'GET' || req.url !== '/prices') return send(404, { error: 'not found' })
  try {
    send(200, await getPrices())
  } catch (error) {
    console.error(error.message)
    send(502, { error: 'price unavailable' })
  }
})
if (!process.env.AWS_LAMBDA_FUNCTION_NAME) server.listen(PORT, '127.0.0.1', () => console.log(`price proxy on 127.0.0.1:${PORT}`))

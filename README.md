# BayarQR

A point of sale for Seeker. The seller types a price in Rupiah, the buyer scans a QR code and pays in SOL or USDC.

I built this for the Long Tail hackathon (Seeker Mobile Apps track). In Indonesia almost everyone already pays by scanning a QR code with QRIS, so I wanted the same habit to work with a Solana wallet, with prices people actually understand.

## How it works

1. The seller connects a wallet and types the price in Rupiah.
2. The app converts it with the live CoinGecko rate and shows a Solana Pay QR code that is valid for 5 minutes.
3. The buyer scans it. The app checks the crypto amount against the current market price and warns if the code asks for more than the Rupiah price says.
4. The buyer signs with their wallet through Mobile Wallet Adapter.
5. The seller's screen turns to PAID once the transaction is confirmed on chain and the full amount has arrived.

## CoinGecko data

- `/simple/price` with `vs_currencies=idr` for SOL and USDC
- Used to quote the sale and again on the buyer's side to check the quote

The API key stays on a small proxy (`server/server.mjs`). It is never bundled in the APK.

## Solana

- Mobile Wallet Adapter for connect and signing
- Solana Pay transfer request URLs, with a unique reference key per sale
- SOL and SPL token (USDC) transfers on devnet

## Run it

You need Node 24, JDK 17, the Android SDK and a wallet app that supports Mobile Wallet Adapter, set to devnet.

```bash
npm install
npm run android
```

The app uses my price proxy at `https://bayarqr-api.framma.id` by default. To run your own:

```bash
COINGECKO_API_KEY=your_key npm run server
EXPO_PUBLIC_PRICE_API=https://your-proxy.example npm run android
```

## Tests

```bash
npm test
```

They cover the amount conversion, the payment URL parser, the transaction layout and the check that decides whether a sale was really paid.

## What is new

Everything under `lib/`, `server/`, `test/` and `components/pay/` was written during the hackathon. The project started from the official `expo-web3js-paper` template from Solana Mobile.

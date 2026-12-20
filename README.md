# BayarQR

A point of sale for Seeker. The seller types a price in Rupiah, the buyer scans a QR code and pays in SOL or USDC.

| Show a QR code                                                                  | Paid                                                              | Overcharge warning                                                                                             | Connect                                                                |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| <img src="docs/1-cashier-qr.png" width="200" alt="QR code for a Rp25.000 sale"> | <img src="docs/2-paid.png" width="200" alt="Sale marked as paid"> | <img src="docs/3-overcharge-warning.png" width="200" alt="Warning that the code asks for ten times the price"> | <img src="docs/4-connect.png" width="200" alt="Connect wallet screen"> |

I built this for the Long Tail hackathon (Seeker Mobile Apps track). In Indonesia almost everyone already pays by scanning a QR code with QRIS, so I wanted the same habit to work with a Solana wallet, with prices people actually understand.

## Try it

1. Download `bayarqr.apk` from the [latest release](https://github.com/frammawiliansyah/bayarqr/releases/latest) and install it on a Seeker, any Android phone or an emulator.
2. Use a wallet that supports Mobile Wallet Adapter and switch it to devnet. On an emulator I use the [Mock MWA Wallet](https://github.com/solana-mobile/mock-mwa-wallet).
3. Get test SOL from [faucet.solana.com](https://faucet.solana.com), and test USDC from [faucet.circle.com](https://faucet.circle.com) if you want to try USDC.
4. Open **Cashier**, type a price and show the QR code. Scan it from **Pay** on a second device, or tap **Share payment link** and paste it there.

The buyer and the seller need to be two different wallets.

## How it works

1. The seller connects a wallet and types the price in Rupiah.
2. The app converts it with the live CoinGecko rate and shows a Solana Pay QR code that is valid for 5 minutes.
3. The buyer scans it. The app checks the crypto amount against the current market price and warns if the code asks for more than the Rupiah price says.
4. The buyer signs with their wallet through Mobile Wallet Adapter.
5. The seller's screen turns to PAID once the transaction is confirmed on chain and the full amount has arrived.

## How CoinGecko API is used

- `/simple/price` with `ids=solana,usd-coin`, `vs_currencies=idr` and `include_last_updated_at=true`
- The seller's screen uses it to turn the Rupiah price into an exact SOL or USDC amount
- The buyer's screen uses it again to check that the code really asks for the Rupiah price it shows, and warns when the gap is more than 3%
- Every screen that shows a price credits CoinGecko

The API key stays on a small proxy (`server/server.mjs`) that caches the answer for 30 seconds. The key is never bundled in the APK.

## How Solana Mobile is used

- Mobile Wallet Adapter for connect, Sign In With Solana, and signing and sending the payment
- Solana Pay transfer request URLs, with a unique reference key per sale so the seller can find that exact payment
- SOL and SPL token (USDC) transfers on devnet
- The phone camera scans the code, so paying takes one scan and one approval

## Run it

You need Node 24, JDK 17, the Android SDK and a wallet app that supports Mobile Wallet Adapter, set to devnet.

```bash
npm install
npm run android
```

Copy `.env.example` to `.env` if you want to change the settings.

The app uses my price proxy at `https://bayarqr-api.framma.id` by default. To run your own:

```bash
COINGECKO_API_KEY=your_key npm run server
EXPO_PUBLIC_PRICE_API=https://your-proxy.example npm run android
```

## Deploy

The live server runs on AWS Lambda behind CloudFront. The API key is read from SSM Parameter Store (`/coingecko/api-key`). With AWS CLI access, update the code with:

```
./server/deploy.sh
```

## Tests

```bash
npm test
```

They cover the amount conversion, the payment URL parser, the transaction layout and the check that decides whether a sale was really paid.

## What was built during the hackathon

Everything under `lib/`, `server/`, `test/` and `components/pay/` was written from 1 December onwards. The project started from the official `expo-web3js-paper` template from Solana Mobile.

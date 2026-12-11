# BayarQR

A point of sale for Seeker. The seller types a price in Rupiah, the buyer scans a QR code and pays in SOL or USDC.

![Sign in, QR code, paid, overcharge warning and wallet screens](docs/screens.png)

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

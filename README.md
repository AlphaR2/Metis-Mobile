# Metis

**Create a market on anything, let anyone discover it and make their call, and play it all as a game.**

**Download the Android APK:** https://github.com/AlphaR2/Metis-Mobile/releases/tag/v1.0.0

Metis is a prediction-market engine on Solana, and this is its mobile app for the Solana Seeker. It has two tabs that run on the same engine:

- **App**: real football markets. Browse matches, back a side, watch the price move while the game is live, then claim your winnings.
- **Game**: Dig, a fast game played on live crypto prices from CoinGecko. Liftoff, Fights and Races are coming next.

Everything runs on **Solana devnet with test USDC**. No real money is involved, and new players can claim test funds from inside the app.

<p align="center"><img src="og-image.png" alt="Metis" width="720"></p>

## Try it

1. Download the APK from the [v1.0.0 release](https://github.com/AlphaR2/Metis-Mobile/releases/tag/v1.0.0) and install it on a Seeker, or on any Android phone with a Solana wallet.
2. Open Metis, connect your Seeker Wallet, and create your trader.
3. Tap **Get test money** to receive devnet USDC.
4. **App tab:** pick a match, choose a side and a stake, and approve it in your wallet. After the result, claim from **Your bets**.
5. **Game tab:** open Dig, pick a coin, a time and Normal or Wild, deposit, and plant where you think the price will go.

## How it works

### Markets (App tab)
- **Real matches** come from the Metis oracle. Each market lists its teams, its stage (open, live, result, paid out) and its current prices.
- **One pool before kickoff.** Every stake goes into a single pool. Once the match is live, the price moves with the game, and you can **lock in profit** by selling your position early.
- **Settlement.** Approved reporters post the result to the Metis Oracle program, Metis Core settles the market from it, and winners **claim straight to their wallet**.

### Dig (Game tab)
- Pick **SOL, BTC, BONK or PUMP**, a session length, and **Normal** or **Wild** for bigger payouts.
- The board rides the live price. You **plant** in the rows where you think the price will be. Safer rows pay less, and riskier rows pay more.
- When the price line crosses a plant, the rock cracks and you keep the payout. Every session **settles from the Dig Vault program back to your wallet**.

## Solana

Metis uses **Seeker Connect** ([`@solana-mobile/seeker-connect-react-native`](https://www.npmjs.com/package/@solana-mobile/seeker-connect-react-native)) to sign with the Seeker Wallet. Metis never holds anyone's keys. Every action is a transaction the player approves in the wallet: backing a side, locking in profit, claiming, and depositing into or settling a Dig session.

Our server builds each transaction. Before the wallet ever shows it, the app checks it ([`features/app/tx-check.ts`](features/app/tx-check.ts)): the player's wallet pays the fee, every program it calls is on a pinned list, and no accounts are hidden behind a lookup table. Anything else is refused before the wallet is asked to sign.

Three Metis programs, all deployed on devnet:

| Program | What it does | Address |
| --- | --- | --- |
| **Metis Core** | Markets: create, pool, live trading, settle, claim | [`D9qzpMLYPvUXv9GTtoQ61PdLDeLkrjs83chFHvbusnCd`](https://explorer.solana.com/address/D9qzpMLYPvUXv9GTtoQ61PdLDeLkrjs83chFHvbusnCd?cluster=devnet) |
| **Metis Oracle** | Results from approved reporters | [`H5wQkTLZcjrSssh7NeKygRTcwXqVYJRPGTUUqdkrmLj4`](https://explorer.solana.com/address/H5wQkTLZcjrSssh7NeKygRTcwXqVYJRPGTUUqdkrmLj4?cluster=devnet) |
| **Dig Vault** | Game deposits, payouts and session settlement | [`4RXPYZwKm5rZqfmXrwNHG37JYKFnnLicftm4ytt3CHy3`](https://explorer.solana.com/address/4RXPYZwKm5rZqfmXrwNHG37JYKFnnLicftm4ytt3CHy3?cluster=devnet) |

## CoinGecko

CoinGecko is the live price layer:

- **Dig** draws its board from CoinGecko's **on-chain trade stream** (the `OnchainTrade` WebSocket channel) for the busiest Solana pools of each coin. Trades are grouped into one-second buckets and volume-weighted, and the coin's `/simple/price` anchors the level. If the stream drops, REST prices keep the game going.
- **The App tab** shows live SOL, BTC, BONK and PUMP prices beside the markets.
- **No API key ships in the app.** Every CoinGecko call goes through our own server, which the app reaches at a public URL.

## Architecture

```
Seeker app (this repo)
  ├─ Seeker Connect ─────────────► Seeker Wallet (signs every transaction)
  ├─ Metis aggregator (public URL) ─ lists markets, builds transactions, reads positions
  └─ Metis worker (public URL)
       ├─ /dig/v1/*  Dig sessions + CoinGecko price proxy
       └─ /m/v1/*    match director + test-money faucet
                         │
                         ▼
            Solana devnet: Metis Core · Metis Oracle · Dig Vault
```

The programs, the aggregator and the worker live in the Metis engine repository. This repo is the mobile client.

## Build from source

Requirements: Node 22.13 or newer, Android Studio or a connected Android device, and the [Expo](https://expo.dev) tooling.

```bash
npm install
cp .env.example .env   # two public URLs: the aggregator and the worker. No secrets.
npx expo run:android
```

Build an installable APK with EAS:

```bash
npx eas-cli build --platform android --profile preview
```

### Tests

```bash
npm run test        # Vitest: transaction checks, money maths, schemas, Dig engine, player progression
npm run ci          # type check, lint, format check and tests
npm run e2e         # emulator + fakewallet end-to-end run (needs an emulator)
```

## Project layout

| Path | What's there |
| --- | --- |
| `app/` | Screens (Expo Router): onboarding, the App and Game tabs, profile, vault, leaderboard, settings |
| `features/app/` | Markets: API client, response schemas, transaction checks, money maths, wallet sheet |
| `features/dig/` | The Dig board, the play window and the price-riding cart |
| `data/` | Dig engine, live price feed, wallet signer |
| `components/seeker-wallet-provider.tsx` | Seeker Connect wiring |
| `ui/`, `theme.ts` | Shared components and the design tokens |

## Built with

Expo · React Native · Seeker Connect · `@solana/kit` · CoinGecko API · Skia · Zustand · TanStack Query

## License

Apache 2.0. See [LICENSE](LICENSE).

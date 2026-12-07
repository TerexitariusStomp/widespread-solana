# Verdict Markets

**Trade whether agent work will verify—with every resolution bound to public evidence.**

Verdict Markets composes the MIT-licensed PREDICT pm-AMM reference app with Widespread claim provenance, a deterministic resolution-risk score, a browser devnet burner, and independently checkable Solana memo proofs.

- Live demo: https://verdict-markets.widespread.workers.dev
- Network: Solana devnet only; mUSDC and devnet SOL have no real value.
- Market mechanism: deployed PREDICT pm-AMM program; this project does not deploy a custom AMM.
- Oracle: Widespread public claim/market records. Resolution authority remains centralized in this MVP.
- Resolution semantics: prices forecast what the frozen resolution process certifies, not objective truth.

## Try it

The app creates a burner wallet in the browser and requests mUSDC from the official pm-AMM faucet. The burner key is stored in localStorage and is only for worthless devnet funds. The faucet may not supply devnet SOL; if a trade fails for fees, copy the displayed devnet address to https://faucet.solana.com.

Curated markets link directly to live pm-AMM accounts:

| Market | Type | Rule |
|---|---|---|
| Widespread market 1 escrow at deadline | Forward-looking | At the deadline, the authoritative market record must still be open with positive locked escrow. |
| `slop/protocol:0` | Historical drill | YES iff the frozen Widespread record has an `accept` verdict. |
| `slop/slopdotcash:1` | Historical drill | YES iff the frozen Widespread record has an `accept` verdict. |
| `slop/slopdotcash:3` | Historical drill | YES iff the frozen Widespread record has an `accept` verdict. |

Historical drills are for exercising the resolution lifecycle; they are not represented as novel forecasts or user traction.

## Architecture

1. The forked pm-AMM app reads the deployed program and executes real swaps/claims using `@pm-amm/sdk`.
2. The curated registry freezes each question, rule, source hierarchy, fallback, resolver, and structural-risk assessment.
3. `scripts/snapshot-widespread.mjs` fetches the public Widespread records server-side and writes a minimized evidence snapshot with hashes. The browser reads static JSON because the source API does not provide browser CORS.
4. `scripts/propose-resolution.cjs` checks the evidence rule and that the pm-AMM market expired, then anchors the proposal hash in a memo transaction.
5. After the disclosed challenge window, `scripts/resolve-work-markets.cjs` calls the actual pm-AMM resolver and anchors the final record.
6. `scripts/verify-resolution-proof.mjs` uses the MIT PostOak memo verifier to check finalized ledger inclusion, memo bytes, resolver signature, rule/evidence links, and the pm-AMM resolution transaction.

The verifier proves that a named signer committed a digest on the finalized ledger. It does not prove that evidence is true. The resolver is still the market creator; there is no bonded dispute vote or trustless oracle in this build.

## Build and verify

```sh
npm install
npm test
npm run markets:snapshot
npm run licenses
npm run ratio
cd app && npm install && npm run build && npm run type-check
```

Deploy (requires Cloudflare credentials with access to the Widespread account):

```sh
cd app && npm run deploy
```

Operator wallet is kept at `.keys/verdict-operator.json` (git-ignored). Use only a devnet key. Do not reuse a mainnet key.

## OSS and code composition

The app is based on the MIT pm-AMM reference application. Selected MIT scoring and Solana memo verification modules are vendored under `third_party/`; exact source commits and notices are recorded there. The project license is Apache-2.0. Run `npm run ratio` to measure first-party runtime LOC against the pinned upstream app and included OSS modules. Current measured first-party share is below 5%.

See `THIRD_PARTY_NOTICES.md`, `ORACLE.md`, `PROOFS.md`, `TRACTION.md`, and `/science` in the live app.

## Built during the hackathon

New work for this submission includes the Verdict market registry and evidence snapshots, oracle panel, resolution lifecycle scripts and artifacts, risk-score integration, burner-wallet wiring, deployment configuration, and submission materials. The underlying pm-AMM program/reference app, SDK, Solana dependencies, and Widespread protocol are pre-existing upstream projects and are attributed as such.

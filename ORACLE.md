# Oracle and Resolution Model

## What is being priced

Each price forecasts the result the predeclared resolution process will certify. It is not a claim that the process reveals objective truth.

## Evidence and rules

- The market registry freezes the resolution rule, source hierarchy, evidence schema, fallback, and resolver before trading.
- Widespread records are fetched server-side and snapshotted into `app/public/data/widespread-snapshot.json`.
- The snapshot includes only the relevant claim/market fields and a SHA-256 digest.
- The evidence panel exposes verdict, model, reported confidence, signature metadata, status, and the snapshot digest.
- Provider-TEE signature objects are shown as metadata only. Historical records do not retain the exact request/response bytes needed for independent hardware-attestation verification.

## Lifecycle

1. A pm-AMM market expires.
2. The operator checks the frozen rule against the latest Widespread snapshot and posts a proposal hash.
3. The challenge deadline is shown in the proof record. Challenges are public links/evidence, not token-weighted votes.
4. After the challenge window, the market authority calls the deployed pm-AMM `resolveMarket`.
5. A final record hash is committed in a separate Solana Memo transaction.
6. The public verifier checks finalized memo bytes, signer, source/rule links, and the resolution transaction.

## Trust assumptions and limitations

- Resolution authority is centralized in the creator key for this MVP.
- There is no bonded proposer, independent M-of-N quorum, on-chain challenge vote, appeal, or post-settlement reversal.
- The memos prove ledger ordering and signer control, not factual truth or an external timestamp.
- Devnet may reset; the app and all devnet tokens are experimental.
- The deterministic risk grade is structural risk, not a prediction of the market outcome.

Future work: bonded independent reviewers, selective escalation, non-correlated judge panels, and explicit post-settlement review. This MVP does not claim to implement those mechanisms.

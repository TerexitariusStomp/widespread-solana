# Third-Party Notices

Verdict Markets is Apache-2.0. It incorporates and adapts commercially usable open-source software; their original licenses and attribution are retained under `third_party/`.

## Vendored application and libraries

- `third_party/pm-amm/` — `sparkfun-labs/pm-amm`, MIT, upstream commit `d5b407b6dbb83272e7dcd5b767270d5fd64786f1`. The `app/` directory is the pm-AMM reference Next.js application, with the MIT license retained in `third_party/pm-amm/LICENSE`. Selected burner-wallet and devnet quickstart examples are retained under `third_party/pm-amm/examples/`.
- `@pm-amm/sdk` 0.2.0 — MIT; npm package, used for on-chain client interactions.
- `third_party/levelfield/` — `Aji-Q/levelfield`, MIT; selected pure scoring engine modules, upstream commit recorded in `UPSTREAM.json`.
- `third_party/postoak-anchor-suite/` — `PostOakLabs/anchor-suite`, MIT; selected Solana memo/Merkle verifier modules, upstream commit recorded in `UPSTREAM.json`.
- Solana Web3.js, SPL Token, Anchor, Next.js, React, OpenNext, and all transitive package licenses are supplied in the app lockfile/package metadata. `npm run licenses` checks the pinned project/vendor notices; run an SBOM/license scanner before commercial distribution.

## Other project components

- `widespread-bridge` is a separate MIT-licensed repository used as the public evidence/provenance API.
- `widespread-solana` pre-existing source files were originally published without a license; this repository is now licensed Apache-2.0. The project does not claim that historical work was part of the hackathon build.

## Modifications

The reference app and selected upstream code are adapted for Verdict Markets. Upstream licenses and notices remain in place. See `third_party/*/UPSTREAM.json` for exact pinned commits.

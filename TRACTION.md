# Traction

Conservative snapshot: four curated devnet markets have been created. One operator-signed YES trade was confirmed on the forward-looking market. The market creation and operator trade are implementation evidence, not independent adoption.

- External traders: **0 confirmed so far**.
- Wash trading: none claimed; operator activity is labeled.
- Historical resolution drills are excluded from user/traction counts.
- Market addresses and signatures are in `PROOFS.md` and `app/public/data/markets.json`.

Metrics are intentionally not inferred from the number of transactions. For a release report, query each market PDA at finalized commitment, deduplicate non-operator signers, and classify actual swap instructions separately from market setup, resolution, LP, and claim operations.

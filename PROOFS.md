# Proofs

All links use Solana devnet. Market creation and trade signatures are live; proposal/finalization records are maintained in `app/public/data/proofs.json`.

## Markets

| Key | Market PDA | Creation transaction |
|---|---|---|
| `live-wide-market-1` | `B6Z9NB3NHjWAsSW9w7nPGGko2q8JaHQWwTL3Ri5E6M4Z` | `49a9A2wAXBXwNKrkUYuofcoLjHSAg7wqwQDWRxQudt86ZkePPRKGfV5MYUPVvxtFcSiSeiBXQvDjT7tjiNLKqhvk` |
| `drill-protocol-0` | `FT7q2ucCP8Bj1bnxRDBfjSoWiCMkJrr54AzVcScigBMm` | `574NRkyFvrEEhrAHGKGRjcCHzLmmCF77vx5ej1UPzgXVzV8wTGDAg6PcakhVNd5cFSWKUqPp5VoYhQv5qNsRKVFb` |
| `drill-slopdotcash-1` | `Q3rbXitzxmjshi36sY1yDYeVQvyFyYrFKThq9siHV4W` | `3uu5DzMYJhpcZzUSfxiGVWkykiSC1mEBxZneTCwtUCXkjpNJb1aBKECkhgBgDhnfRBiLJ5SnMbeF453NDkiLHcA8` |
| `drill-slopdotcash-3` | `38nANBjxwzHwroH9ibJBDgJPQ4RL78eoSSH16vhHaFwJ` | `DaQUVovjQ4YQghDhrmS4ZrdVca76UVQ2aWvbDafsoKY312Eu4Jgjodotm8st2UQPGikQzHmDqxxqh23pytofxr1` |

## Trade

- Operator devnet wallet bought YES for 1 mUSDC on `live-wide-market-1`.
- Transaction: `3Wdec2rCZ5Z8Gme9T5Uj9fsCLdoGMmXYD16Szvr5nfrAJsHTHabT5vKTQ97HPmxgA17Jp3dzrVd4K7XBvPFYUjrZ`
- This is a functional integration check, not independent user adoption.

## Verify

After a proof is finalized:

```sh
npm run verify:proof -- drill-protocol-0
```

The verifier queries finalized devnet transactions. The expected source snapshot and frozen rule are in the proof JSON. A successful memo check proves that the resolver signed a ledger commitment to the record digest; it does not validate the truth of Widespread's adjudication.

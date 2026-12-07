// Submit a canonical proposal hash in a memo-only devnet transaction.
const path = require("path");
const { Connection, PublicKey, loadWallet, makeClient, sendMemo, readJson, writeJson, sha256Hex, RPC } = require("./pmamm.cjs");
const key = process.argv[2];
const proposedOutcome = process.argv[3];
if (!key || !["yes", "no"].includes(proposedOutcome)) {
  console.error("usage: node scripts/propose-resolution.cjs <market-key> <yes|no>"); process.exit(2);
}
(async () => {
  const registryPath = path.join(__dirname, "../app/public/data/markets.json");
  const snapPath = path.join(__dirname, "../app/public/data/widespread-snapshot.json");
  const proofsPath = path.join(__dirname, "../app/public/data/proofs.json");
  const registry = readJson(registryPath, { markets: [] });
  const market = registry.markets.find((x) => x.key === key);
  if (!market) throw new Error(`unknown market: ${key}`);
  const snapshot = readJson(snapPath, null);
  if (!snapshot) throw new Error("take a Widespread snapshot first");
  const evidence = snapshot.markets.find((x) => x.key === key);
  const source = evidence?.source;
  const expectedOutcome = market.widespread.type === "claim"
    ? (source?.adjudication?.verdict === "accept" ? "yes" : "no")
    : (source?.status === "open" && BigInt(source?.locked || "0") > 0n ? "yes" : "no");
  if (proposedOutcome !== expectedOutcome) {
    throw new Error(`evidence rule yields ${expectedOutcome}; refusing proposal for ${proposedOutcome}`);
  }
  const conn = new Connection(RPC, "confirmed");
  const kp = loadWallet();
  const client = makeClient(conn, kp);
  const onchainMarket = await client.fetchMarket(new PublicKey(market.marketPda));
  if (!onchainMarket || Math.floor(Date.now() / 1000) < Number(onchainMarket.endTs.toString())) {
    throw new Error("pm-AMM market must be expired before proposing a resolution");
  }
  const now = new Date().toISOString();
  const proposal = {
    schema: "verdict-resolution-proposal/v1", key,
    marketPda: market.marketPda, marketId: market.marketId,
    proposedOutcome, proposedAt: now,
    resolutionRuleHash: market.resolutionRuleHash,
    evidenceSourceHash: evidence?.sourceHash || null,
    evidence: evidence?.source || null,
    resolver: loadWallet().publicKey.toBase58(),
    challengeWindowSecs: market.resolution.challengeWindowSecs,
    challengeUntil: new Date(Date.now() + market.resolution.challengeWindowSecs * 1000).toISOString(),
  };
  const payloadHash = sha256Hex(proposal);
  const memo = `sha256:${payloadHash}`;
  const signature = await sendMemo(conn, kp, memo);
  const row = { key, proposal, payloadHash, memo, signature, cluster: "devnet" };
  const proofs = readJson(proofsPath, { schema: "verdict-proofs/v1", proofs: [] });
  proofs.proofs = [...proofs.proofs.filter((x) => x.key !== key), row];
  writeJson(proofsPath, proofs);
  console.log(JSON.stringify({ key, outcome: proposedOutcome, signature, payloadHash, challengeUntil: proposal.challengeUntil }, null, 2));
})().catch((e) => { console.error(e.message || e); process.exit(1); });

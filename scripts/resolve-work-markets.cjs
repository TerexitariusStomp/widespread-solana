// Finalize a proposed market outcome after its disclosed challenge window.
const path = require("path");
const { Connection, PublicKey, loadWallet, makeClient, readJson, writeJson, sendMemo, sha256Hex, RPC } = require("./pmamm.cjs");
const key = process.argv[2];
if (!key) { console.error("usage: node scripts/resolve-work-markets.cjs <market-key>"); process.exit(2); }
(async () => {
  const registryPath = path.join(__dirname, "../app/public/data/markets.json");
  const proofsPath = path.join(__dirname, "../app/public/data/proofs.json");
  const registry = readJson(registryPath, { markets: [] });
  const market = registry.markets.find((x) => x.key === key);
  const proofs = readJson(proofsPath, { schema: "verdict-proofs/v1", proofs: [] });
  const proof = proofs.proofs.find((x) => (x.key || x.proposal?.key) === key);
  if (!market || !proof) throw new Error("market/proposal missing");
  if (Date.now() < Date.parse(proof.proposal.challengeUntil)) throw new Error(`challenge window open until ${proof.proposal.challengeUntil}`);
  const conn = new Connection(RPC, "confirmed");
  const kp = loadWallet();
  const client = makeClient(conn, kp);
  const marketPk = new PublicKey(market.marketPda);
  const current = await client.fetchMarket(marketPk);
  if (!current.resolved) {
    const tx = await client.send.resolveMarket(marketPk, proof.proposal.proposedOutcome);
    proof.resolutionTx = tx;
  } else {
    proof.resolutionTx = proof.resolutionTx || null;
  }
  const finalRecord = {
    schema: "verdict-final-resolution/v1", key,
    marketPda: market.marketPda, marketId: market.marketId,
    outcome: proof.proposal.proposedOutcome,
    proposalHash: proof.payloadHash,
    proposalMemoTx: proof.signature,
    resolutionTx: proof.resolutionTx,
    resolutionRuleHash: market.resolutionRuleHash,
    evidenceSourceHash: proof.proposal.evidenceSourceHash,
    finalizedAt: new Date().toISOString(),
    resolver: kp.publicKey.toBase58(),
    cluster: "devnet",
  };
  const finalHash = sha256Hex(finalRecord);
  const finalMemo = `sha256:${finalHash}`;
  const finalMemoTx = await sendMemo(conn, kp, finalMemo);
  proof.finalRecord = finalRecord;
  proof.finalHash = finalHash;
  proof.finalMemo = finalMemo;
  proof.finalMemoTx = finalMemoTx;
  writeJson(proofsPath, proofs);
  console.log(JSON.stringify({ key, resolutionTx: proof.resolutionTx, finalMemoTx, finalHash }, null, 2));
})().catch((e) => { console.error(e.message || e); process.exit(1); });

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const base = process.env.WIDESPREAD_API || "https://widespread.fyi";
const [registry, state, chainMarkets] = await Promise.all([
  readFile(resolve(root, "app/public/data/markets.json"), "utf8").then(JSON.parse),
  fetch(`${base}/api/state`).then((r) => { if (!r.ok) throw new Error(`state HTTP ${r.status}`); return r.json(); }),
  fetch(`${base}/api/markets?market_id=1`).then((r) => { if (!r.ok) throw new Error(`market HTTP ${r.status}`); return r.json(); }),
]);
const claims = new Map((state.claims || []).map((x) => [x.id, x]));
const markets = new Map(chainMarkets.market ? [[String(chainMarkets.market.marketId), chainMarkets.market]] : []);
const rows = registry.markets.map((market) => {
  const source = market.widespread.type === "claim"
    ? claims.get(market.widespread.id)
    : markets.get(String(market.widespread.id));
  const row = source ? {
    id: source.id, marketId: source.marketId, status: source.status,
    locked: source.locked, claim: source.claim,
    adjudication: source.adjudication && {
      verdict: source.adjudication.verdict, reasoning: source.adjudication.reasoning,
      confidence: source.adjudication.confidence, model: source.adjudication.model,
      signature_id: source.adjudication.signature_id, tee_signature: source.adjudication.tee_signature,
    },
    spec: source.spec || source.bounty?.spec,
    payout_trace: source.payout_trace,
  } : { missing: true };
  return {
    key: market.key, widespreadId: market.widespread.id, source: row,
    sourceHash: createHash("sha256").update(JSON.stringify(row)).digest("hex"),
  };
});
const snapshot = {
  schema: "verdict-widespread-snapshot/v1", generatedAt: new Date().toISOString(),
  apiGeneratedAt: state.generated_at, markets: rows,
};
snapshot.snapshotHash = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
await writeFile(resolve(root, "app/public/data/widespread-snapshot.json"), JSON.stringify(snapshot, null, 2) + "\n");
console.log(JSON.stringify({ markets: rows.length, hash: snapshot.snapshotHash }));

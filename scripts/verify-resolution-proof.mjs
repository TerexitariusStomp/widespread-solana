import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { verifySolanaMemoBinding } from "../third_party/postoak-anchor-suite/solana.mjs";
const require = createRequire(import.meta.url);
const { sha256Hex } = require("./pmamm.cjs");
const root = resolve(import.meta.dirname, "..");
const key = process.argv[2];
const rpcUrl = process.env.RPC_URL || "https://api.devnet.solana.com";
const cluster = process.env.CLUSTER || "devnet";
const read = (file) => readFile(resolve(root, file), "utf8").then(JSON.parse);
const [registry, proofs, snapshot] = await Promise.all([
  read("app/public/data/markets.json"), read("app/public/data/proofs.json"),
  read("app/public/data/widespread-snapshot.json"),
]);
const selected = proofs.proofs.filter((proof) => !key || (proof.key || proof.proposal?.key) === key);
const failures = [];
async function verifyMemo(signature, signer, hash, label) {
  const response = await fetch(rpcUrl, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: [signature, { commitment: "finalized", maxSupportedTransactionVersion: 0, encoding: "jsonParsed" }] }) }).then((r) => r.json());
  if (!response.result) return failures.push(`${label}: transaction is not finalized`);
  const result = await verifySolanaMemoBinding({
    type: "solana-memo", cluster, signature, slot: response.result.slot,
    commitment: "finalized", signer, anchored_hash: `sha256:${hash}`,
  }, { rpcUrl, signerAllowlist: signer });
  if (!result.ok) failures.push(`${label}: ${result.reasons.join("; ")}`);
}
for (const proof of selected) {
  const market = registry.markets.find((row) => row.key === proof.key);
  const evidence = snapshot.markets.find((row) => row.key === proof.key);
  if (!market || sha256Hex(proof.proposal) !== proof.payloadHash) failures.push(`${proof.key}: proposal or registry invalid`);
  else {
    if (proof.proposal.resolutionRuleHash !== market.resolutionRuleHash) failures.push(`${proof.key}: rules changed`);
    if (evidence?.sourceHash !== proof.proposal.evidenceSourceHash) failures.push(`${proof.key}: evidence snapshot changed`);
    await verifyMemo(proof.signature, proof.proposal.resolver, proof.payloadHash, `${proof.key} proposal`);
    if (proof.finalRecord) {
      if (sha256Hex(proof.finalRecord) !== proof.finalHash) failures.push(`${proof.key}: final record hash mismatch`);
      else await verifyMemo(proof.finalMemoTx, proof.finalRecord.resolver, proof.finalHash, `${proof.key} final anchor`);
      const tx = await fetch(rpcUrl, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: [proof.resolutionTx, { commitment: "finalized", maxSupportedTransactionVersion: 0, encoding: "jsonParsed" }] }) }).then((r) => r.json());
      const message = tx.result?.transaction?.message;
      if (!message?.accountKeys?.some((account) => account.pubkey === market.marketPda) ||
          !message.instructions?.some((ix) => ix.programId === "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y")) {
        failures.push(`${proof.key}: finalized pm-AMM resolution is missing or does not reference this market`);
      }
    }
  }
}
console.log(JSON.stringify({ ok: failures.length === 0, cluster, verified: selected.map((x) => x.key), failures }, null, 2));
if (failures.length) process.exit(1);

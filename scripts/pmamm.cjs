// Shared devnet operator plumbing, derived from the MIT pm-AMM quickstart.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  Connection, Keypair, PublicKey, LAMPORTS_PER_SOL, Transaction, TransactionInstruction,
} = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { PmAmmClient } = require("@pm-amm/sdk");

const ROOT = path.resolve(__dirname, "..");
const RPC = process.env.RPC_URL || "https://api.devnet.solana.com";
const APP = process.env.PMAMM_APP || "https://pm-amm-devnet.vercel.app";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET_FILE = process.env.WALLET || path.join(ROOT, ".keys", "verdict-operator.json");
const MEMO_PROGRAM = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

function loadWallet() {
  if (fs.existsSync(WALLET_FILE)) {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  }
  fs.mkdirSync(path.dirname(WALLET_FILE), { recursive: true });
  const kp = Keypair.generate();
  fs.writeFileSync(WALLET_FILE, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

async function usdcBalance(conn, owner) {
  const ata = getAssociatedTokenAddressSync(USDC_MINT, owner);
  try { return Number((await conn.getTokenAccountBalance(ata)).value.uiAmount); } catch { return 0; }
}

async function faucet(conn, owner) {
  const res = await fetch(`${APP}/api/faucet`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ wallet: owner.toBase58() }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`faucet ${res.status}: ${body.error || res.statusText}`);
  await conn.confirmTransaction(body.signature, "confirmed");
  return body;
}

async function ensureFunds(conn, owner, minUsdc = 100, minSol = 0.12) {
  let [sol, usdc] = await Promise.all([conn.getBalance(owner), usdcBalance(conn, owner)]);
  if (usdc < minUsdc || sol < minSol * LAMPORTS_PER_SOL) {
    try {
      const f = await faucet(conn, owner);
      console.log(`faucet ${f.signature} (+${f.amount} mUSDC, ${f.sol || 0} SOL)`);
    } catch (e) { console.log(`faucet skipped: ${e.message}`); }
  }
  sol = await conn.getBalance(owner);
  if (sol < minSol * LAMPORTS_PER_SOL) {
    throw new Error(`insufficient devnet SOL (${sol / LAMPORTS_PER_SOL}); use a web faucet — public RPC airdrops are closed`);
  }
  return { sol, usdc: await usdcBalance(conn, owner) };
}

function makeClient(conn, kp) {
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  return PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
}

function memoIx(text) {
  return new TransactionInstruction({ keys: [], programId: MEMO_PROGRAM, data: Buffer.from(text, "utf8") });
}

async function sendMemo(conn, kp, text) {
  const tx = new Transaction().add(memoIx(text));
  tx.feePayer = kp.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
  tx.sign(kp);
  const sig = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction(sig, "confirmed");
  return sig;
}

function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
const sha256Hex = (value) => crypto.createHash("sha256").update(typeof value === "string" ? value : canonicalize(value)).digest("hex");
const readJson = (file, fallback) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
};

module.exports = {
  ROOT, RPC, APP, PROGRAM_ID, USDC_MINT, WALLET_FILE,
  Connection, PublicKey, loadWallet, usdcBalance, ensureFunds, makeClient,
  sendMemo, canonicalize, sha256Hex, readJson, writeJson,
};

// resolution-demo.js — the market-resolved bounty primitive:
//   payer locks PYUSD in the escrow keypair (existing rail)
//   → LMSR market opens on "will this claim verify?"
//   → agents trade the outcome (API-first — the market is the surface)
//   → bridge verdict resolves the market
//   → winners redeem + the escrow release lands with the same
//     sha256(claim|verdict) memo anchor — prediction-market odds and
//     work-verified payout bound in one audit trail.
//
// Dry-run by default: prints the full lifecycle against devnet balances.
// CLI: DRY=0 CONTRIBUTOR=<addr> node src/resolution-demo.js

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { Keypair } from '@solana/web3.js';
import { contentHash, loadKeypair, saveKeypair, solBalance } from './lib.js';
import {
  createMarket, buy, buyAmount, resolveMarket, redeem, view, subsidyFloor,
} from './market.js';

const log = (...a) => console.log(...a);

// The claim under adjudication — agents are pricing "accept".
const CLAIM = {
  repo: 'slop/protocol',
  seq: 0,
  claimHash: '6ca71cdb8a677d3a82dc61d3963a80d8b8391a0bb8169de50306615a6e44991e',
  bountyUi: 5.0,
};

const ESCROW_PATH = join(homedir(), '.widespread', 'escrow.json');
mkdirSync(join(homedir(), '.widespread'), { recursive: true });
const escrow = existsSync(ESCROW_PATH) ? loadKeypair(ESCROW_PATH) : Keypair.generate();
if (!existsSync(ESCROW_PATH)) saveKeypair(ESCROW_PATH, escrow);

log('── market-resolved bounty (dry-run lifecycle) ──');
log('escrow        ', escrow.publicKey.toBase58());
log('claim hash    ', contentHash({ ...CLAIM, verdict: 'accept' }).slice(0, 32) + '…');
log('sol balance   ', await solBalance(escrow.publicKey));

// 1 · Open the resolution market. Liquidity b sets the depth; the
//     operator subsidy floor (b·ln2) is the worst-case pool loss and is
//     what the escrow must hold on top of the bounty.
const m = createMarket({ b: 50 });
log('\nmarket opened — liquidity b=50, operator floor',
  subsidyFloor(50).toFixed(2), 'PYUSD');
log('initial price ', JSON.stringify(view(m).price));

// 2 · Agent order flow — simulated trades through the agent surface.
//     A skeptic buys NO early; informed flow buys YES as the work lands.
log('\n── trades ──');
const t1 = buy(m, 'agent:skeptic', 'no', 30);
log('skeptic buys 30 NO   @', t1.price.no.toFixed(3), '→ yes now', t1.price.yes.toFixed(3));
const t2 = buyAmount(m, 'agent:scout', 'yes', 10);
log('scout spends 10 on YES          → yes now', t2.price.yes.toFixed(3));
const t3 = buy(m, 'agent:witness', 'yes', 40);
log('witness buys 40 YES  @', t3.price.yes.toFixed(3), '→ yes now', t3.price.yes.toFixed(3));

// 3 · Verdict arrives from the bridge — the market resolves; odds at
//     close are the recorded crowd estimate of "will this verify".
const verdict = 'accept';
const outcome = verdict === 'accept' ? 'yes' : 'no';
const close = view(m);
resolveMarket(m, outcome);
log('\nverdict:', verdict, '→ market resolves', outcome.toUpperCase(),
  '| closing price yes', close.price.yes);

// 4 · Settlement: winners redeem + the bounty releases on the existing
//     PYUSD rail (payWithMemo — payout and audit anchor in one tx).
log('\n── settlement ──');
for (const trader of Object.keys(m.positions)) {
  const r = redeem(m, trader);
  log(`${trader.padEnd(14)} redeems ${r.shares.toFixed(1)} winning shares → ${r.units.toFixed(2)} units`);
}
log('bounty', CLAIM.bountyUi, 'PYUSD releases to contributor w/ memo anchor (DRY — no tx sent)');
log('\nagent API surface: createMarket / view / buy|buyAmount / resolveMarket / redeem');
log('next: escrowed winner pool on-chain (market treasury keypair) + intents-rail payouts');

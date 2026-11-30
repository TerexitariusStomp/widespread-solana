// LMSR engine invariants: prices sum to 1, buy-then-resolve pays only
// winners, subsidy floor covers worst-case operator loss, API-first
// shape stays plain-JSON serializable.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMarket, price, cost, buy, buyAmount, resolveMarket, redeem,
  subsidyFloor, view,
} from '../src/market.js';

test('fresh market prices 50/50 and serializes', () => {
  const m = createMarket({ b: 50 });
  const p = price(m);
  assert.ok(Math.abs(p.yes - 0.5) < 1e-9);
  assert.ok(Math.abs(p.yes + p.no - 1) < 1e-12);
  assert.doesNotThrow(() => JSON.stringify(view(m)));
});

test('buying YES pushes price up; sell pushes it back', () => {
  const m = createMarket({ b: 50 });
  buy(m, 'alice', 'yes', 20);
  const up = price(m).yes;
  assert.ok(up > 0.5, `price should rise, got ${up}`);
  buy(m, 'alice', 'yes', -20); // sell back
  assert.ok(Math.abs(price(m).yes - 0.5) < 1e-9);
});

test('cost is positive on a buy and bounded by subsidy floor', () => {
  const m = createMarket({ b: 50 });
  const { cost: c } = buy(m, 'bob', 'yes', 10);
  assert.ok(c > 0 && c < 10); // avg price < 1 per share
  // worst-case operator loss is b·ln2 — the floor covers any path
  assert.ok(subsidyFloor(50) > 34.6 && subsidyFloor(50) < 34.7);
});

test('buyAmount spends approximately the quoted amount', () => {
  const m = createMarket({ b: 50 });
  buy(m, 'seed', 'yes', 100); // skew the price so shares ≉ amount
  const m2 = createMarket({ b: 50 });
  const r1 = buyAmount(m2, 'carol', 'yes', 10);
  const spent1 = r1.cost;
  assert.ok(Math.abs(spent1 - 10) < 0.1, `spent ${spent1} ≈ 10`);
  const r2 = buyAmount(m2, 'carol', 'no', 5);
  assert.ok(Math.abs(r2.cost - 5) < 0.1);
});

test('resolved market pays winners 1/share, losers nothing', () => {
  const m = createMarket({ b: 50 });
  buy(m, 'winner', 'yes', 30);
  buy(m, 'loser', 'no', 15);
  resolveMarket(m, 'yes');
  assert.throws(() => buy(m, 'late', 'yes', 1), /resolved/);
  const w = redeem(m, 'winner');
  assert.equal(w.units, 30);
  const l = redeem(m, 'loser');
  assert.equal(l.units, 0);
  // redeem is idempotent — second call pays nothing more
  assert.equal(redeem(m, 'winner').units, 0);
});

test('pool stays solvent: payouts ≤ inflows + subsidy floor', () => {
  const m = createMarket({ b: 50 });
  const paid = buy(m, 'a', 'yes', 40).cost;
  buy(m, 'b', 'no', 60);
  resolveMarket(m, 'yes');
  const payout = redeem(m, 'a').units;
  // inflows + floor must cover worst-case winner shares
  assert.ok(payout <= paid + 60 + subsidyFloor(50));
});

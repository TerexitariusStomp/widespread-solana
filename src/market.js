// market.js — binary outcome-token market for "will this claim verify?"
// resolution markets. Hanson LMSR (2003) — the canonical scoring-rule
// AMM: prices are posterior odds, the cost function guarantees bounded
// operator loss, and resolution pays winners 1 unit/share.
//
// Why LMSR and not pm-AMM: Paradigm's pm-AMM gives LPs uniform-exposure
// payoff, but its implementations (metaDAOproject/futarchy) are BUSL-1.1 —
// commercially unusable without a grant (verified in-repo LICENSE). LMSR
// is published math, unlicensed, and the honest tool for a
// resolution-market demo. If a permissively-licensed pm-AMM lands, this
// module's surface (state/price/buy/resolve/redeem) is the swap point.
//
// API-first (Moltbet precedent — markets headless for agents won the SF
// x402 hackathon): state is plain JSON; applyTrade is the agent-callable
// surface. No IO, no keys — settlement rides the existing PYUSD rail.

const exp = Math.exp, log = Math.log;

/** LMSR cost C(q) = b·ln(Σ e^(q_i/b)). */
export function cost({ q, b }) {
  const m = Math.max(q.yes, q.no); // log-sum-exp for numerical headroom
  return b * (m / b + log(exp((q.yes - m) / b) + exp((q.no - m) / b)));
}

/** Marginal price of YES = posterior implied by outstanding shares. */
export function price({ q, b }) {
  const eY = exp(q.yes / b), eN = exp(q.no / b);
  return { yes: eY / (eY + eN), no: eN / (eY + eN) };
}

export function createMarket({ b = 50 } = {}) {
  if (!(b > 0)) throw new Error('LMSR liquidity b must be > 0');
  return { b, q: { yes: 0, no: 0 }, positions: {}, open: true, outcome: null };
}

/**
 * Buy `shares` of `side` ('yes'|'no') — returns cost (positive = trader
 * pays the pool; a sell is a negative-shares buy, cost may go negative).
 * The trade IS the record: positions are claimable on resolve.
 */
export function buy(state, trader, side, shares) {
  if (!state.open) throw new Error('market resolved');
  if (side !== 'yes' && side !== 'no') throw new Error('side must be yes|no');
  if (typeof shares !== 'number' || !Number.isFinite(shares)) {
    throw new Error('shares must be finite');
  }
  const before = cost(state);
  state.q[side] += shares;
  const c = cost(state) - before;
  const p = (state.positions[trader] ||= { yes: 0, no: 0, paid: 0 });
  p[side] += shares;
  p.paid += c;
  return { cost: c, price: price(state) };
}

/** Cost-quoted trade — how many shares `amount` buys (bisection on the
 * closed-form buy; honest numeric solve, not a sampled approximation). */
export function buyAmount(state, trader, side, amount) {
  if (amount <= 0) throw new Error('amount must be > 0');
  // Adaptive bracket: at extreme prices `amount` buys ~amount/price
  // shares — double hi until the cost curve overshoots the budget.
  let lo = 0, hi = amount;
  for (let i = 0; i < 64; i++) {
    const probe = JSON.parse(JSON.stringify(state));
    if (costDelta(probe, side, hi) >= amount) break;
    hi *= 2;
  }
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    const probe = JSON.parse(JSON.stringify(state));
    const c = costDelta(probe, side, mid);
    if (c < amount) lo = mid; else hi = mid;
  }
  const shares = (lo + hi) / 2;
  return buy(state, trader, side, shares);
}

const costDelta = (probe, side, shares) => {
  const before = cost(probe);
  probe.q[side] += shares;
  return cost(probe) - before;
};

/** Resolve on the oracle verdict — the market stops trading; winners
 * redeem 1 unit/share against the market pool + escrowed subsidy. */
export function resolveMarket(state, outcome) {
  if (outcome !== 'yes' && outcome !== 'no') throw new Error('outcome must be yes|no');
  state.open = false;
  state.outcome = outcome;
  return state;
}

/** Redeem a trader's winning shares → units owed (0 after redeem). */
export function redeem(state, trader) {
  if (state.open || !state.outcome) throw new Error('market not resolved');
  const p = state.positions[trader];
  const owed = p ? Math.max(0, p[state.outcome]) : 0;
  if (p) p[state.outcome] = 0;
  return { trader, shares: owed, units: owed };
}

/** Operator-subsidy floor: worst-case LMSR loss = b·ln(2). Fund the pool
 * with this and the market is solvent for every outcome path. */
export const subsidyFloor = (b) => b * Math.LN2;

/** JSON snapshot — the agent-facing market view. */
export function view(state) {
  const p = price(state);
  return {
    open: state.open, outcome: state.outcome, b: state.b,
    price: { yes: +p.yes.toFixed(4), no: +p.no.toFixed(4) },
    shares: { ...state.q },
    traders: Object.keys(state.positions).length,
    subsidyFloor: +subsidyFloor(state.b).toFixed(4),
  };
}

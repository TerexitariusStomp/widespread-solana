var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// third_party/levelfield/engine.ts
var engine_exports = {};
__export(engine_exports, {
  CONSERVATIVE_DEFAULT_LEVEL: () => CONSERVATIVE_DEFAULT_LEVEL,
  WEIGHTS: () => WEIGHTS,
  bandFor: () => bandFor,
  buildSummary: () => buildSummary,
  computeScore: () => computeScore
});
module.exports = __toCommonJS(engine_exports);
var WEIGHTS = {
  D1: 0.3,
  // Outcome Control — decisive
  D3: 0.25,
  // Insider Tradability — decisive
  D2: 0.2,
  // Knowledge Circle
  D4: 0.15,
  // Disclosure Synchronicity
  D5: 0.1
  // Outcome Manufacturability — amplifier
};
var CONSERVATIVE_DEFAULT_LEVEL = 4;
function bandFor(score) {
  if (score < 25) return "low";
  if (score < 50) return "moderate";
  if (score < 75) return "elevated";
  return "high";
}
var CB1_FLOORS = { 3: 80, 4: 90, 5: 95 };
var CB2_FLOORS = { 3: 75, 4: 85, 5: 90 };
function computeScore(voted, lib) {
  if (voted.length !== 5) {
    throw new Error(`Expected 5 voted dimensions, got ${voted.length}`);
  }
  const dimensions = voted.map((v) => {
    const anchor = lib.dimensions.find((d) => d.id === v.dimension);
    if (!anchor) throw new Error(`Unknown dimension ${v.dimension} \u2014 not in anchor library`);
    const effectiveLevel = v.insufficientInfo || v.level === null ? CONSERVATIVE_DEFAULT_LEVEL : v.level;
    return { ...v, name: anchor.name, weight: WEIGHTS[v.dimension], effectiveLevel };
  });
  const notes = [];
  const dim = (id) => {
    const d = dimensions.find((x) => x.dimension === id);
    if (!d) throw new Error(`Missing dimension ${id}`);
    return d;
  };
  const setLevel = (id, l, why) => {
    const d = dim(id);
    if (d.effectiveLevel !== l) {
      notes.push(`${id} adjusted from level ${d.effectiveLevel} to ${l}: ${why}`);
      d.effectiveLevel = l;
    }
  };
  if (dim("D1").effectiveLevel === 5 && dim("D2").effectiveLevel === 1) {
    setLevel("D2", 3, "the person who decides the outcome knows it before it is executed (anchor guidance, D2)");
  }
  if (dim("D2").effectiveLevel === 1 && dim("D5").effectiveLevel <= 2) {
    setLevel("D3", 1, "no early-knowledge window and no realistic manufacturer \u2014 no insider to constrain (anchor guidance, D3)");
  }
  const raw = dimensions.reduce((s, d) => s + d.weight * ((d.effectiveLevel - 1) / 4), 0);
  let overallScore = Math.round(raw * 100);
  let circuitBreaker = null;
  const level = (id) => dim(id).effectiveLevel;
  const cb1Floor = level("D1") === 5 ? CB1_FLOORS[level("D3")] : void 0;
  const cb2Floor = level("D5") === 5 ? CB2_FLOORS[level("D3")] ?? (level("D2") === 1 ? 85 : void 0) : void 0;
  if (cb1Floor !== void 0) {
    overallScore = Math.max(overallScore, cb1Floor);
    circuitBreaker = "CB-1";
    notes.push(`CB-1 floor ${cb1Floor} applied (D1 at level 5, D3 at level ${level("D3")})`);
  } else if (cb2Floor !== void 0) {
    overallScore = Math.max(overallScore, cb2Floor);
    circuitBreaker = "CB-2";
    notes.push(`CB-2 floor ${cb2Floor} applied (D5 at level 5, D3 at level ${level("D3")}, D2 at level ${level("D2")})`);
  }
  return { overallScore, band: bandFor(overallScore), circuitBreaker, dimensions, notes };
}
var DRIVER_SENTENCES = {
  D1: {
    3: "The outcome is decided by collective public behavior.",
    4: "The outcome is produced by an institutional decision, which widens the circle of people who know it early.",
    5: "The outcome is decided by a single person's discretionary choice."
  },
  D2: {
    3: "A handful of people know the outcome before you do, with no formal controls.",
    4: "Dozens of people know the outcome before it is public.",
    5: "A large, unbounded group knows the outcome before it is public."
  },
  D3: {
    3: "Nothing but workplace policy stops the people who know from trading on it.",
    4: "It is unclear that any rule stops the people who know from trading on it.",
    5: "Nothing stops the people who know the outcome from trading on it themselves."
  },
  D4: {
    3: "The outcome is disclosed whenever the discloser chooses.",
    4: "The outcome leaks out through media rather than a single official release.",
    5: "The party with a stake in the outcome also controls when it becomes public."
  },
  D5: {
    3: "The outcome could be deliberately brought about by coordinated parties.",
    4: "A small group could deliberately produce this outcome.",
    5: "One party could produce this outcome unilaterally, at trivial cost."
  }
};
function buildSummary(out) {
  if (out.circuitBreaker === "CB-1") {
    return "The outcome is decided by a single person who faces no effective restriction on trading it.";
  }
  if (out.circuitBreaker === "CB-2") {
    return "Someone free to trade this market could unilaterally cause the outcome.";
  }
  if (out.band === "low") {
    const elevated = [...out.dimensions].filter((d) => d.effectiveLevel >= 4).sort((a, b) => b.weight * (b.effectiveLevel - 1) - a.weight * (a.effectiveLevel - 1));
    if (elevated.length > 0) {
      return `Overall structural risk is low, though ${elevated[0].name} is elevated \u2014 see the dimension detail.`;
    }
    return "No structural early-knowledge advantage is apparent: the outcome is produced and disclosed in ways no participant controls.";
  }
  const risky = [...out.dimensions].filter((d) => d.effectiveLevel >= 3).sort((a, b) => b.weight * (b.effectiveLevel - 1) - a.weight * (a.effectiveLevel - 1));
  const top = risky[0];
  const sentence = top && DRIVER_SENTENCES[top.dimension][top.effectiveLevel];
  return sentence ?? "Some structural properties of this event permit early knowledge by others.";
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CONSERVATIVE_DEFAULT_LEVEL,
  WEIGHTS,
  bandFor,
  buildSummary,
  computeScore
});

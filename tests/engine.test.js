const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../docs/engine.js");
const { goals, ideas, capacity } = require("../docs/ideas.js");

const W = E.DEFAULT_WEIGHTS;
const copy = value => JSON.parse(JSON.stringify(value));
const named = name => copy(ideas.find(idea => idea.name === name));
const decide = idea => E.prioritise([idea], goals, W, 1000).rows[0].decision;

test("impact counts the strongest outcome for 60% and discounts weak evidence", () => {
  const idea = named("Lease review assistant"); // ratings 4, 2, 4, 0, seen elsewhere
  assert.ok(Math.abs(E.claimedImpact(idea) - 64) < 1e-9);
  assert.ok(Math.abs(E.impactScore(idea) - 51.2) < 1e-9);
  idea.evidence = "assumed";
  assert.ok(Math.abs(E.impactScore(idea) - 38.4) < 1e-9);
});

test("goal score is the share of the weighted agenda supported", () => {
  const all = { goals: Object.fromEntries(goals.map(g => [g.key, 3])) };
  assert.equal(E.goalScore(all, goals), 100);
  assert.equal(E.goalScore({ goals: { revenue: 3 } }, goals), 25);
  assert.equal(E.goalScore(all, goals.map(g => ({ ...g, weight: 0 }))), 0);
});

test("raising a goal's weight lifts an idea that serves it", () => {
  const energy = named("Building energy optimisation");
  const greener = goals.map(g => g.key === "carbon" ? { ...g, weight: 50 } : g);
  assert.ok(E.goalScore(energy, greener) > E.goalScore(energy, goals));
});

test("severe harm is always high risk", () => {
  const idea = named("Lease review assistant");
  idea.risk = { impact: 5, complexity: 1, reliance: 1 };
  assert.equal(E.riskTier(idea), "High");
});

test("evidence on every check halves the risk, and a plan earns half of that", () => {
  const idea = named("Lease review assistant");
  const inherent = E.inherentRisk(idea);
  const setAll = value => Object.keys(idea.checks).forEach(key => { idea.checks[key] = value; });
  setAll(0); assert.equal(E.residualRisk(idea), inherent);
  setAll(1); assert.equal(E.residualRisk(idea), inherent * 0.75);
  setAll(2); assert.equal(E.residualRisk(idea), inherent * 0.5);
});

test("no score or weighting gets past a red line or a failed check", () => {
  const idea = named("Automatic credit limit decisions");
  Object.keys(idea.impact).forEach(key => { idea.impact[key] = 5; });
  Object.keys(idea.feasibility).forEach(key => { idea.feasibility[key] = 5; });
  for (const weights of [W, { impact: 100, goals: 0, feasibility: 0, risk: 0 }]) {
    assert.equal(E.prioritise([idea], goals, weights, 1000).rows[0].decision, "Fix first");
  }
  Object.keys(idea.checks).forEach(key => { idea.checks[key] = 1; });
  assert.equal(decide(idea), "Build now");
  idea.redLine = "Not allowed";
  assert.equal(decide(idea), "Stop");
});

test("an idea without a baseline goes to Discover", () => {
  const idea = named("Lease review assistant");
  idea.metric.baseline = null;
  assert.equal(decide(idea), "Discover");
  idea.metric = null;
  assert.equal(decide(idea), "Discover");
});

test("an idea that is hard to deliver goes to Prepare", () => {
  assert.equal(decide(named("Personal savings coach")), "Prepare");
});

test("funding never exceeds capacity", () => {
  for (let limit = 0; limit <= 110; limit++) {
    const { rows, used } = E.prioritise(ideas, goals, W, limit);
    const spent = rows.filter(r => r.decision === "Build now").reduce((a, r) => a + r.idea.effort, 0);
    assert.equal(spent, used);
    assert.ok(used <= limit);
  }
});

test("a gated idea is never funded, however the weights move", () => {
  const share = E.stability(ideas, goals, W, 1000);
  ideas.filter(E.gate).forEach(idea => assert.equal(share[idea.id], 0, idea.name));
});

test("the stability check gives the same answer each time", () => {
  assert.deepEqual(E.stability(ideas, goals, W, capacity), E.stability(ideas, goals, W, capacity));
});

test("sample ratings stay on their scales", () => {
  const within = (values, low, high) => Object.values(values).every(v => Number.isInteger(v) && v >= low && v <= high);
  assert.equal(new Set(ideas.map(i => i.id)).size, ideas.length);
  ideas.forEach(idea => {
    assert.ok(within(idea.impact, 0, 5) && within(idea.goals, 0, 3) && within(idea.feasibility, 1, 5)
      && within(idea.risk, 1, 5) && within(idea.checks, 0, 2), idea.name);
    assert.ok(E.EVIDENCE[idea.evidence], idea.name);
  });
});

test("the results quoted in the README still hold", () => {
  const { rows, used } = E.prioritise(ideas, goals, W, capacity);
  const count = decision => rows.filter(r => r.decision === decision).length;
  assert.equal(used, 29);
  assert.deepEqual(["Build now", "Next in line", "Prepare", "Discover", "Fix first", "Stop"].map(count), [6, 7, 1, 1, 4, 1]);
  assert.deepEqual(E.uncoveredGoals(rows, goals).map(g => g.key), ["revenue"]);
  const simple = E.simpleRanking(ideas, capacity).map(idea => rows.find(r => r.idea === idea));
  assert.equal(simple.length, 6);
  assert.deepEqual(simple.filter(r => E.gate(r.idea)).map(r => r.idea.name),
    ["Automatic credit limit decisions", "Mood tracking in video meetings"]);
});

// Scoring rules for the AI opportunity prioritiser.
// Plain functions with no page code, so the browser and the tests share them.
(function (root) {
  "use strict";

  const OUTCOMES = [
    { key: "financial", name: "Financial" },
    { key: "customer", name: "Customer" },
    { key: "employee", name: "Employee" },
    { key: "society", name: "Society and environment" }
  ];

  // How much of the claimed impact counts, given the proof behind it.
  const EVIDENCE = {
    assumed: { name: "Assumed", factor: 0.6 },
    benchmark: { name: "Seen elsewhere", factor: 0.8 },
    piloted: { name: "Shown in a pilot", factor: 1 }
  };

  const FEASIBILITY = [
    { key: "data", name: "Data readiness", weight: 0.35 },
    { key: "technology", name: "Technical maturity", weight: 0.25 },
    { key: "process", name: "Fit with process and systems", weight: 0.2 },
    { key: "people", name: "Skills and willingness to adopt", weight: 0.2 }
  ];

  // The three dimensions MAS sets as a minimum for rating AI risk.
  const RISK = [
    { key: "impact", name: "Harm if it is wrong", weight: 0.5 },
    { key: "complexity", name: "Complexity", weight: 0.2 },
    { key: "reliance", name: "Reliance on the AI", weight: 0.3 }
  ];

  // NIST's seven characteristics of trustworthy AI, as questions.
  const CHECKS = [
    { key: "valid", name: "Valid and reliable", question: "How will we test accuracy, and what is the pass mark?" },
    { key: "safe", name: "Safe", question: "What is the worst outcome, and how do we stop or reverse it?" },
    { key: "secure", name: "Secure and resilient", question: "How is it protected from misuse, and what happens if it fails?" },
    { key: "accountable", name: "Accountable and transparent", question: "Which named person owns the outcome, and will people know AI is used?" },
    { key: "explainable", name: "Explainable", question: "Can we give an affected person the reason for a result?" },
    { key: "privacy", name: "Privacy-enhanced", question: "Is personal data necessary, permitted and minimised?" },
    { key: "fair", name: "Fair", question: "Which groups could be treated worse, and how will we measure it?" }
  ];

  const CHECK_STATES = ["No plan", "Planned and owned", "Tested"];

  // Checks that must at least be planned before an idea can be funded.
  const CHECKS_NEEDED = { Low: 3, Medium: 5, High: 7 };

  const DEFAULT_WEIGHTS = { impact: 35, goals: 25, feasibility: 25, risk: 15 };

  const MIN_FEASIBILITY = 50;

  const sum = values => values.reduce((a, b) => a + b, 0);
  const weighted = (parts, ratings) =>
    20 * sum(parts.map(part => part.weight * ratings[part.key]));

  // The strongest outcome counts for 60% and the average of the others for
  // 40%, so a focused idea is not punished for doing one thing well.
  function claimedImpact(idea) {
    const ratings = OUTCOMES.map(o => idea.impact[o.key]).sort((a, b) => b - a);
    const others = ratings.slice(1);
    return 20 * (0.6 * ratings[0] + 0.4 * sum(others) / others.length);
  }

  const impactScore = idea => claimedImpact(idea) * EVIDENCE[idea.evidence].factor;

  // Share of the weighted strategic agenda the idea supports. Contribution
  // runs from 0 (none) to 3 (the goal depends on it).
  function goalScore(idea, goals) {
    const total = sum(goals.map(g => g.weight));
    if (total === 0) return 0;
    return 100 * sum(goals.map(g => g.weight * (idea.goals[g.key] || 0) / 3)) / total;
  }

  const feasibilityScore = idea => weighted(FEASIBILITY, idea.feasibility);
  const inherentRisk = idea => weighted(RISK, idea.risk);

  function riskTier(idea) {
    const score = inherentRisk(idea);
    if (score >= 70 || idea.risk.impact === 5) return "High";
    return score >= 45 ? "Medium" : "Low";
  }

  const checksPlanned = idea => CHECKS.filter(c => idea.checks[c.key] >= 1).length;

  // Full evidence on all seven checks halves the risk. A plan earns half that.
  function residualRisk(idea) {
    const strength = sum(CHECKS.map(c => idea.checks[c.key])) / (2 * CHECKS.length);
    return inherentRisk(idea) * (1 - 0.5 * strength);
  }

  const hasMeasure = idea => Boolean(idea.metric && idea.metric.name
    && Number.isFinite(idea.metric.baseline) && Number.isFinite(idea.metric.target)
    && idea.metric.baseline !== idea.metric.target);

  function score(idea, goals, weights) {
    const parts = {
      impact: impactScore(idea),
      goals: goalScore(idea, goals),
      feasibility: feasibilityScore(idea),
      risk: 100 - residualRisk(idea)
    };
    const total = sum(Object.values(weights));
    const priority = total === 0 ? 0
      : sum(Object.keys(parts).map(k => weights[k] * parts[k])) / total;
    return { parts, priority };
  }

  // Gates come before the score. Each returns the first reason not to build.
  function gate(idea) {
    if (idea.redLine) {
      return { decision: "Stop", reason: idea.redLine };
    }
    const tier = riskTier(idea);
    const planned = checksPlanned(idea);
    if (planned < CHECKS_NEEDED[tier]) {
      const missing = CHECKS.filter(c => idea.checks[c.key] === 0).map(c => c.name.toLowerCase());
      return {
        decision: "Fix first",
        reason: `${tier} risk needs ${CHECKS_NEEDED[tier]} of 7 responsible AI checks planned; it has ${planned}. No plan yet for: ${missing.join(", ")}.`
      };
    }
    if (!hasMeasure(idea)) {
      return { decision: "Discover", reason: "No measured starting point and target, so impact could never be shown. Measure today's performance first." };
    }
    const feasibility = feasibilityScore(idea);
    if (feasibility < MIN_FEASIBILITY) {
      const weakest = FEASIBILITY.reduce((a, b) => idea.feasibility[b.key] < idea.feasibility[a.key] ? b : a);
      return { decision: "Prepare", reason: `Feasibility is ${Math.round(feasibility)}, below the minimum of ${MIN_FEASIBILITY}. Start with ${weakest.name.toLowerCase()}.` };
    }
    return null;
  }

  // Rank everything, then fund eligible ideas in order until capacity runs out.
  // An idea too big for what is left is passed over so smaller ones can use it.
  function prioritise(ideas, goals, weights, capacity) {
    const rows = ideas
      .map(idea => ({ idea, tier: riskTier(idea), residual: residualRisk(idea), ...score(idea, goals, weights) }))
      .sort((a, b) => b.priority - a.priority || a.idea.name.localeCompare(b.idea.name));
    let left = capacity;
    rows.forEach((row, i) => {
      row.rank = i + 1;
      const blocked = gate(row.idea);
      if (blocked) {
        Object.assign(row, blocked);
      } else if (row.idea.effort <= left) {
        left -= row.idea.effort;
        row.decision = "Build now";
        row.reason = "Passes every check and fits the available capacity.";
      } else {
        row.decision = "Next in line";
        row.reason = `Passes every check, but needs ${row.idea.effort} person-months and ${left} were left when its turn came.`;
      }
    });
    return { rows, used: capacity - left };
  }

  // The usual shortcut: claimed impact and ease only, funded to the same capacity.
  function simpleRanking(ideas, capacity) {
    let left = capacity;
    return ideas
      .map(idea => ({ idea, value: (claimedImpact(idea) + feasibilityScore(idea)) / 2 }))
      .sort((a, b) => b.value - a.value || a.idea.name.localeCompare(b.idea.name))
      .filter(({ idea }) => {
        if (idea.effort > left) return false;
        left -= idea.effort;
        return true;
      })
      .map(({ idea }) => idea);
  }

  function randomFrom(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // How often each idea is funded when every weight moves by up to half.
  function stability(ideas, goals, weights, capacity, runs = 500, seed = 7) {
    const random = randomFrom(seed);
    const shake = value => value * (0.5 + random());
    const counts = {};
    ideas.forEach(idea => { counts[idea.id] = 0; });
    for (let i = 0; i < runs; i++) {
      const g = goals.map(goal => ({ ...goal, weight: shake(goal.weight) }));
      const w = Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, shake(v)]));
      prioritise(ideas, g, w, capacity).rows.forEach(row => {
        if (row.decision === "Build now") counts[row.idea.id]++;
      });
    }
    return Object.fromEntries(Object.entries(counts).map(([id, n]) => [id, n / runs]));
  }

  // A goal is covered when a funded idea contributes to it directly (2 or 3).
  const uncoveredGoals = (rows, goals) => goals.filter(goal => goal.weight > 0
    && !rows.some(row => row.decision === "Build now" && row.idea.goals[goal.key] >= 2));

  const api = {
    OUTCOMES, EVIDENCE, FEASIBILITY, RISK, CHECKS, CHECK_STATES, CHECKS_NEEDED, DEFAULT_WEIGHTS,
    claimedImpact, impactScore, goalScore, feasibilityScore, inherentRisk, residualRisk, riskTier,
    checksPlanned, hasMeasure, gate, prioritise, simpleRanking, stability, uncoveredGoals
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof self !== "undefined" ? self : this);

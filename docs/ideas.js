// Invented data. The company, its goals, the ideas and every rating are made up.
(function (root) {
  "use strict";

  const goals = [
    { key: "revenue", name: "Grow customer revenue", weight: 25 },
    { key: "experience", name: "Improve customer experience", weight: 20 },
    { key: "productivity", name: "Raise productivity", weight: 25 },
    { key: "compliance", name: "Strengthen risk and compliance", weight: 20 },
    { key: "carbon", name: "Cut carbon emissions", weight: 10 }
  ];

  const keyed = keys => values => Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  const impact = keyed(["financial", "customer", "employee", "society"]);       // 0 to 5
  const goalLinks = keyed(goals.map(goal => goal.key));                         // 0 to 3
  const feasibility = keyed(["data", "technology", "process", "people"]);       // 1 to 5
  const risk = keyed(["impact", "complexity", "reliance"]);                     // 1 to 5
  const checks = keyed(["valid", "safe", "secure", "accountable", "explainable", "privacy", "fair"]); // 0 to 2
  const metric = (name, unit, baseline, target) => ({ name, unit, baseline, target });

  const ideas = [
    {
      name: "Suspicious payment triage", division: "Financial Services", source: "Process", effort: 6,
      problem: "Investigators spend most of their day closing alerts that turn out to be harmless.",
      metric: metric("Alerts closed as harmless", "%", 92, 75), evidence: "benchmark",
      impact: impact([4, 1, 4, 3]), goals: goalLinks([0, 0, 2, 3, 0]), feasibility: feasibility([4, 4, 3, 3]),
      risk: risk([4, 3, 2]), checks: checks([1, 1, 1, 2, 1, 1, 1])
    },
    {
      name: "Automatic credit limit decisions", division: "Financial Services", source: "Strategy", effort: 9,
      problem: "Customers wait days for a credit limit decision, and many go elsewhere.",
      metric: metric("Applications decided the same day", "%", 40, 85), evidence: "benchmark",
      impact: impact([5, 3, 2, 1]), goals: goalLinks([3, 2, 2, 0, 0]), feasibility: feasibility([4, 4, 3, 3]),
      risk: risk([5, 4, 5]), checks: checks([1, 1, 1, 1, 0, 1, 0])
    },
    {
      name: "Regulatory change tracker", division: "Financial Services", source: "Process", effort: 5,
      problem: "Compliance staff read every new rule by hand to work out which policies it affects.",
      metric: metric("Days to assess a rule change", "days", 15, 5), evidence: "assumed",
      impact: impact([3, 0, 4, 1]), goals: goalLinks([0, 0, 2, 3, 0]), feasibility: feasibility([4, 4, 4, 3]),
      risk: risk([3, 3, 2]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Market report drafting", division: "Financial Services", source: "People", effort: 3,
      problem: "Analysts rebuild the same weekly report from the same sources.",
      metric: metric("Hours to prepare a report", "hours", 12, 5), evidence: "piloted",
      impact: impact([2, 2, 3, 0]), goals: goalLinks([1, 1, 2, 0, 0]), feasibility: feasibility([5, 5, 5, 4]),
      risk: risk([2, 2, 2]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Personal savings coach", division: "Financial Services", source: "Strategy", effort: 10,
      problem: "Many customers have too little saved to cover an emergency.",
      metric: metric("Customers with three months of savings", "%", 22, 30), evidence: "assumed",
      impact: impact([4, 5, 0, 3]), goals: goalLinks([3, 3, 0, 0, 0]), feasibility: feasibility([2, 3, 2, 2]),
      risk: risk([4, 4, 3]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Contact centre answer assistant", division: "Telecom", source: "People", effort: 5,
      problem: "Agents search five systems while the customer waits on the line.",
      metric: metric("Average call length", "minutes", 9.5, 7), evidence: "piloted",
      impact: impact([3, 4, 4, 0]), goals: goalLinks([1, 3, 3, 0, 0]), feasibility: feasibility([4, 4, 4, 3]),
      risk: risk([2, 3, 2]), checks: checks([2, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Network fault assistant", division: "Telecom", source: "Process", effort: 8,
      problem: "Engineers sort through hundreds of related alarms to find one root cause.",
      metric: metric("Hours to restore service", "hours", 6.2, 4.5), evidence: "benchmark",
      impact: impact([4, 4, 3, 1]), goals: goalLinks([1, 3, 3, 1, 0]), feasibility: feasibility([3, 3, 3, 3]),
      risk: risk([3, 4, 3]), checks: checks([1, 1, 1, 1, 1, 1, 0])
    },
    {
      name: "Retention offer targeting", division: "Telecom", source: "Strategy", effort: 4,
      problem: "Discounts go to customers who would have stayed anyway.",
      metric: metric("Customers leaving each month", "%", 2.1, 1.8), evidence: "benchmark",
      impact: impact([5, 2, 1, 0]), goals: goalLinks([3, 1, 0, 0, 0]), feasibility: feasibility([4, 5, 4, 4]),
      risk: risk([3, 2, 3]), checks: checks([1, 0, 1, 1, 1, 1, 0])
    },
    {
      name: "Complaint theme detection", division: "Telecom", source: "People", effort: 2,
      problem: "New service problems stay hidden in complaint text for weeks.",
      metric: metric("Days to spot a new issue", "days", 21, 3), evidence: "piloted",
      impact: impact([2, 4, 2, 1]), goals: goalLinks([1, 3, 1, 2, 0]), feasibility: feasibility([5, 5, 4, 4]),
      risk: risk([2, 2, 1]), checks: checks([2, 1, 1, 1, 1, 2, 1])
    },
    {
      name: "Self-running refund agent", division: "Telecom", source: "Supplier", effort: 5,
      problem: "Simple refunds wait in a queue for approval.",
      metric: metric("Refunds settled the same day", "%", 30, 80), evidence: "assumed",
      impact: impact([3, 4, 3, 0]), goals: goalLinks([1, 3, 2, 0, 0]), feasibility: feasibility([3, 3, 2, 2]),
      risk: risk([4, 4, 5]), checks: checks([0, 1, 1, 0, 1, 1, 0])
    },
    {
      name: "Lease review assistant", division: "Real Estate", source: "Process", effort: 4,
      problem: "Key dates and break clauses are typed out of leases by hand, and some are missed.",
      metric: metric("Hours to review a lease", "hours", 3.5, 1), evidence: "benchmark",
      impact: impact([4, 2, 4, 0]), goals: goalLinks([1, 0, 3, 2, 0]), feasibility: feasibility([4, 4, 4, 3]),
      risk: risk([2, 3, 2]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Building energy optimisation", division: "Real Estate", source: "Strategy", effort: 7,
      problem: "Heating and cooling run at full power in half-empty buildings.",
      metric: metric("Energy used per square metre", "kWh", 185, 160), evidence: "piloted",
      impact: impact([4, 1, 1, 5]), goals: goalLinks([0, 0, 1, 1, 3]), feasibility: feasibility([4, 4, 3, 3]),
      risk: risk([3, 3, 3]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Office demand forecast", division: "Real Estate", source: "Process", effort: 4,
      problem: "Space is leased for the busiest day, and most desks sit empty.",
      metric: metric("Desks unused on an average day", "%", 52, 35), evidence: "benchmark",
      impact: impact([4, 2, 2, 3]), goals: goalLinks([0, 1, 2, 0, 2]), feasibility: feasibility([4, 5, 3, 3]),
      risk: risk([2, 2, 2]), checks: checks([2, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Flood exposure screening", division: "Real Estate", source: "Strategy", effort: 5,
      problem: "Nobody can say which properties face serious flood risk.",
      metric: metric("Sites with a climate risk rating", "%", 10, 100), evidence: "assumed",
      impact: impact([3, 1, 1, 4]), goals: goalLinks([0, 0, 0, 3, 1]), feasibility: feasibility([3, 4, 4, 4]),
      risk: risk([2, 3, 2]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "Automatic rent pricing", division: "Real Estate", source: "Supplier", effort: 6,
      problem: "Rents are reviewed once a year and lag behind the market.",
      metric: metric("Rent index against market", "points", 96, 100), evidence: "assumed",
      impact: impact([5, 1, 1, 0]), goals: goalLinks([3, 0, 0, 0, 0]), feasibility: feasibility([3, 4, 3, 2]),
      risk: risk([4, 3, 4]), checks: checks([0, 0, 1, 1, 0, 1, 0])
    },
    {
      name: "Predictive lift maintenance", division: "Real Estate", source: "Process", effort: 6,
      problem: "Lifts are repaired after they fail, not before.",
      metric: metric("Lift outages each month", "outages", 18, 10), evidence: "benchmark",
      impact: impact([3, 4, 2, 2]), goals: goalLinks([0, 2, 2, 1, 0]), feasibility: feasibility([2, 4, 3, 3]),
      risk: risk([3, 2, 2]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    },
    {
      name: "CV ranking for recruiters", division: "Group functions", source: "People", effort: 4,
      problem: "Recruiters cannot read every application for popular roles.",
      metric: metric("Recruiter hours per hire", "hours", 14, 8), evidence: "assumed",
      impact: impact([3, 0, 4, 0]), goals: goalLinks([0, 0, 3, 0, 0]), feasibility: feasibility([4, 4, 4, 3]),
      risk: risk([5, 3, 4]), checks: checks([0, 1, 1, 1, 0, 1, 0])
    },
    {
      name: "Mood tracking in video meetings", division: "Group functions", source: "Supplier", effort: 5,
      problem: "Managers want early warning that people may resign.",
      metric: metric("Staff leaving each year", "%", 14, 11), evidence: "assumed",
      impact: impact([4, 0, 5, 0]), goals: goalLinks([0, 0, 2, 0, 0]), feasibility: feasibility([4, 4, 4, 3]),
      risk: risk([5, 4, 3]), checks: checks([0, 0, 1, 0, 0, 0, 0]),
      redLine: "Inferring employees' emotions at work is prohibited by Article 5(1)(f) of the EU AI Act, outside medical and safety uses."
    },
    {
      name: "Company-wide chat assistant", division: "Group functions", source: "Supplier", effort: 6,
      problem: "Teams have asked for a general AI assistant like the one they use at home.",
      metric: null, evidence: "assumed",
      impact: impact([3, 1, 4, 0]), goals: goalLinks([0, 0, 2, 0, 0]), feasibility: feasibility([4, 5, 4, 4]),
      risk: risk([3, 4, 2]), checks: checks([0, 1, 1, 1, 0, 1, 1])
    },
    {
      name: "Invoice matching", division: "Group functions", source: "Process", effort: 3,
      problem: "Finance staff match invoices to orders line by line.",
      metric: metric("Invoices matched without manual work", "%", 55, 85), evidence: "benchmark",
      impact: impact([3, 1, 3, 0]), goals: goalLinks([0, 0, 3, 1, 0]), feasibility: feasibility([5, 5, 4, 4]),
      risk: risk([2, 1, 3]), checks: checks([1, 1, 1, 1, 1, 1, 1])
    }
  ].map((idea, i) => ({ id: `S${String(i + 1).padStart(2, "0")}`, redLine: null, ...idea }));

  const data = { goals, ideas, capacity: 30 };
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  else root.SampleData = data;
})(typeof self !== "undefined" ? self : this);

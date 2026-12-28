(function () {
  "use strict";
  const E = window.Engine;
  const STORE = "ai-opportunity-prioritiser";
  const $ = id => document.getElementById(id);
  const copy = value => JSON.parse(JSON.stringify(value));

  const sample = () => ({ ...copy(window.SampleData), weights: { ...E.DEFAULT_WEIGHTS } });
  let state = load();
  let selected = null;
  let result = null;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      if (saved && Array.isArray(saved.ideas) && saved.ideas.length && saved.goals && saved.weights) return saved;
    } catch (error) { /* Storage is blocked or unreadable: start from the sample. */ }
    return sample();
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (error) { /* Works without saving. */ }
  }

  // Builds an element. Text is always set as text, never as HTML.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (key === "class") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key in node && key !== "list") node[key] = value;
      else node.setAttribute(key, value);
    });
    node.append(...children.filter(child => child !== null && child !== undefined));
    return node;
  }

  function svg(tag, props = {}, ...children) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(props).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...children);
    return node;
  }

  // Three groups, each with its own colour and shape.
  const GROUPS = {
    fund: { label: "Build now", decisions: ["Build now"] },
    wait: { label: "Next in line, Prepare or Discover", decisions: ["Next in line", "Prepare", "Discover"] },
    hold: { label: "Fix first or Stop", decisions: ["Fix first", "Stop"] }
  };
  const groupOf = decision => Object.keys(GROUPS).find(key => GROUPS[key].decisions.includes(decision));

  function shape(group, x, y, r) {
    const props = { class: `shape ${group}` };
    if (group === "fund") return svg("circle", { ...props, cx: x, cy: y, r });
    if (group === "wait") return svg("rect", { ...props, x: x - r * 0.88, y: y - r * 0.88, width: r * 1.76, height: r * 1.76, rx: 3 });
    const d = r * 1.25;
    return svg("path", { ...props, d: `M${x} ${y - d}L${x + d} ${y}L${x} ${y + d}L${x - d} ${y}Z` });
  }
  const icon = group => svg("svg", { viewBox: "0 0 20 20", "aria-hidden": "true" }, shape(group, 10, 10, 7));
  const decisionTag = decision => el("span", { class: "decision" }, icon(groupOf(decision)), decision);

  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const list = names => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

  function update() {
    result = E.prioritise(state.ideas, state.goals, state.weights, state.capacity);
    result.stability = E.stability(state.ideas, state.goals, state.weights, state.capacity);
    if (!result.rows.some(row => row.idea.id === selected)) selected = result.rows[0].idea.id;
    save();
    renderDivisions();
    $("capacity").max = Math.max(110, state.capacity);
    $("capacity").value = state.capacity;
    $("capacity-value").textContent = `${state.capacity} person-months`;
    renderSummary();
    renderPortfolio();
    renderComparison();
  }

  const shown = () => result.rows.filter(row => $("division").value === "" || row.idea.division === $("division").value);

  function renderDivisions() {
    const current = $("division").value;
    const names = [...new Set(state.ideas.map(idea => idea.division))];
    $("division").replaceChildren(el("option", { value: "" }, "All"), ...names.map(name => el("option", { value: name }, name)));
    $("division").value = names.includes(current) ? current : "";
  }

  function renderSummary() {
    const funded = result.rows.filter(row => row.decision === "Build now");
    const held = result.rows.filter(row => groupOf(row.decision) === "hold");
    const lines = [el("p", {}, el("strong", {}, `${funded.length} of ${plural(result.rows.length, "idea")} can be built now`),
      `, using ${result.used} of ${state.capacity} person-months. Responsible AI checks hold back ${held.length}.`)];
    E.uncoveredGoals(result.rows, state.goals).forEach(goal => {
      const next = result.rows.find(row => row.decision === "Next in line" && row.idea.goals[goal.key] >= 2);
      lines.push(el("p", {}, `No funded idea directly serves "${goal.name}". `,
        next ? `The highest-ranked idea ready to serve it is ${next.idea.name}, at ${plural(next.idea.effort, "person-month")}.`
          : "No idea that serves it is ready, so look for new ones there."));
    });
    $("summary").replaceChildren(...lines);
  }

  function renderPortfolio() {
    renderMatrix();
    renderRanking();
    renderDetail();
  }

  function choose(id) {
    selected = id;
    renderPortfolio();
  }

  function renderMatrix() {
    const W = 640, H = 460, left = 52, right = 18, top = 18, bottom = 46;
    const x = value => left + (value - 20) / 80 * (W - left - right);
    const y = value => H - bottom - value / 100 * (H - top - bottom);
    const chart = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Ideas by feasibility and impact. The table below lists the same values." });
    [20, 40, 60, 80, 100].forEach(v => {
      const label = svg("text", { x: x(v), y: H - bottom + 18, "text-anchor": "middle" }); label.textContent = v;
      chart.append(svg("line", { class: "grid", x1: x(v), x2: x(v), y1: top, y2: H - bottom }), label);
    });
    [0, 20, 40, 60, 80, 100].forEach(v => {
      const label = svg("text", { x: left - 9, y: y(v) + 4, "text-anchor": "end" }); label.textContent = v;
      chart.append(svg("line", { class: "grid", x1: left, x2: W - right, y1: y(v), y2: y(v) }), label);
    });
    const text = (value, props) => { const node = svg("text", props); node.textContent = value; chart.append(node); };
    text("Feasibility", { x: (left + W - right) / 2, y: H - 9, "text-anchor": "middle" });
    text("Impact", { x: 15, y: (top + H - bottom) / 2, "text-anchor": "middle", transform: `rotate(-90 15 ${(top + H - bottom) / 2})` });
    chart.append(svg("line", { class: "minimum", x1: x(50), x2: x(50), y1: top, y2: H - bottom }));
    text("Minimum to build", { x: x(50) - 7, y: top + 13, "text-anchor": "end" });

    const placed = [];
    shown().forEach(row => {
      const px = x(row.parts.feasibility);
      let py = y(row.parts.impact);
      // Ideas with nearly equal scores are nudged apart so each can be selected.
      while (placed.some(p => Math.hypot(p[0] - px, p[1] - py) < 21)) py += 5;
      placed.push([px, py]);
      const label = svg("text", { class: "label", x: px, y: py + 4, "text-anchor": "middle" }); label.textContent = row.rank;
      const mark = svg("g", { class: `mark${row.idea.id === selected ? " selected" : ""}`, tabindex: "0", role: "button", "data-id": row.idea.id,
        "aria-label": `${row.rank}. ${row.idea.name}: impact ${Math.round(row.parts.impact)}, feasibility ${Math.round(row.parts.feasibility)}, ${row.decision}` },
        svg("circle", { cx: px, cy: py, r: 16, fill: "transparent" }), shape(groupOf(row.decision), px, py, 11), label);
      const pick = () => { choose(row.idea.id); $("matrix").querySelector(".selected").focus(); hideTip(); };
      mark.addEventListener("click", pick);
      mark.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(); } });
      mark.addEventListener("pointerenter", () => showTip(mark, row));
      mark.addEventListener("focus", () => showTip(mark, row));
      mark.addEventListener("pointerleave", hideTip);
      mark.addEventListener("blur", hideTip);
      chart.append(mark);
    });
    $("legend").replaceChildren(...Object.entries(GROUPS).map(([key, group]) => el("span", {}, icon(key), group.label)));
    $("matrix").replaceChildren(chart);
  }

  function showTip(mark, row) {
    const tip = $("tooltip");
    tip.replaceChildren(el("strong", {}, row.idea.name), `Impact ${Math.round(row.parts.impact)}, feasibility ${Math.round(row.parts.feasibility)}. ${row.decision}.`);
    tip.hidden = false;
    const box = mark.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(box.left, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${box.top > tip.offsetHeight + 12 ? box.top - tip.offsetHeight - 6 : box.bottom + 6}px`;
  }
  function hideTip() { $("tooltip").hidden = true; }

  function renderRanking() {
    const heads = [["Rank", 1], ["Idea"], ["Division"], ["Priority", 1], ["Impact", 1], ["Goals", 1], ["Feasibility", 1], ["Risk"], ["Person-months", 1], ["Holds up", 1], ["Decision"]];
    const cell = (value, num) => el("td", num ? { class: "num" } : {}, value);
    $("ranking").replaceChildren(
      el("thead", {}, el("tr", {}, ...heads.map(([name, num]) => el("th", { scope: "col", class: num ? "num" : "" }, name)))),
      el("tbody", {}, ...shown().map(row => el("tr", { class: row.idea.id === selected ? "selected" : "" },
        cell(String(row.rank), 1),
        cell(el("button", { type: "button", onclick: () => { choose(row.idea.id); $("detail").scrollIntoView({ block: "nearest" }); } }, row.idea.name)),
        cell(row.idea.division),
        ...[row.priority, row.parts.impact, row.parts.goals, row.parts.feasibility].map(v => cell(String(Math.round(v)), 1)),
        cell(row.tier), cell(String(row.idea.effort), 1),
        cell(`${Math.round(100 * result.stability[row.idea.id])}%`, 1), cell(decisionTag(row.decision))))));
  }

  function bars(entries) {
    return el("dl", { class: "bars" }, ...entries.map(([name, value]) => el("div", {}, el("dt", {}, name),
      el("dd", { class: "track" }, el("span", { class: "fill", style: `width:${value}%` })), el("dd", { class: "value" }, String(Math.round(value))))));
  }

  function renderDetail() {
    const row = result.rows.find(r => r.idea.id === selected);
    const { idea } = row;
    const links = state.goals.filter(goal => idea.goals[goal.key] > 0);
    const depth = ["", "indirectly", "directly", "the goal depends on it"];
    const measure = E.hasMeasure(idea)
      ? `${idea.metric.name}: from ${idea.metric.baseline} to ${idea.metric.target} ${idea.metric.unit}. ${E.EVIDENCE[idea.evidence].name}, so ${Math.round(100 * E.EVIDENCE[idea.evidence].factor)}% of the claimed impact counts.`
      : "Not defined yet.";
    $("detail").replaceChildren(
      el("h3", {}, idea.name),
      el("p", { class: "muted" }, `${idea.division}. ${plural(idea.effort, "person-month")}. Rank ${row.rank}.`),
      el("p", {}, idea.problem),
      el("div", { class: "verdict" }, el("strong", {}, decisionTag(row.decision)), row.reason),
      bars([["Impact", row.parts.impact], ["Strategic goals", row.parts.goals], ["Feasibility", row.parts.feasibility], ["Low remaining risk", row.parts.risk]]),
      el("h4", {}, "How impact will be measured"), el("p", {}, measure),
      el("h4", {}, "Goals it serves"),
      links.length ? el("ul", {}, ...links.map(goal => el("li", {}, `${goal.name}: ${depth[idea.goals[goal.key]]}`))) : el("p", {}, "None."),
      el("h4", {}, "Responsible AI"),
      el("p", {}, `${row.tier} risk. ${E.checksPlanned(idea)} of 7 checks planned, ${E.CHECKS_NEEDED[row.tier]} needed. Risk is ${Math.round(E.inherentRisk(idea))} before controls and ${Math.round(row.residual)} with them. Change a check to see the effect.`),
      el("div", { class: "checks" }, ...E.CHECKS.map(check => el("label", {},
        el("span", {}, check.name, el("small", {}, check.question)),
        choice(E.CHECK_STATES.map((name, i) => [i, name]), idea.checks[check.key], {
          "data-check": check.key,
          onchange: event => {
            idea.checks[check.key] = Number(event.target.value);
            update();
            $("detail").querySelector(`[data-check="${check.key}"]`).focus();
          }
        })))),
      ...(idea.own ? [el("div", { class: "actions" }, el("button", { type: "button", onclick: () => { state.ideas = state.ideas.filter(i => i !== idea); update(); } }, "Remove this idea"))] : []));
  }

  function renderComparison() {
    const simple = E.simpleRanking(state.ideas, state.capacity);
    const rowOf = idea => result.rows.find(row => row.idea === idea);
    const blocked = simple.map(rowOf).filter(row => ["Stop", "Fix first", "Discover", "Prepare"].includes(row.decision));
    const intro = `Ranking on claimed value and ease alone would fund ${plural(simple.length, "idea")} with the same capacity. ` +
      (blocked.length ? `${blocked.length} of them ${blocked.length === 1 ? "is" : "are"} not ready to fund:` : "All of them pass the gates.");
    $("comparison").replaceChildren(el("p", {}, intro),
      el("ul", {}, ...blocked.map(row => el("li", {}, el("strong", {}, `${row.idea.name}: `), row.reason))));
  }

  // Goals and weights
  function slider(name, value, change) {
    const id = `w-${name.replace(/\W+/g, "-")}`;
    const output = el("output", { htmlFor: id }, String(value));
    return el("div", {}, el("label", { htmlFor: id }, name),
      el("input", { id, type: "range", min: 0, max: 50, step: 5, value, oninput: event => {
        output.textContent = event.target.value;
        change(Number(event.target.value));
        update();
      } }), output);
  }

  function renderSettings() {
    const names = { impact: "Impact", goals: "Strategic goals", feasibility: "Feasibility", risk: "Low remaining risk" };
    $("goal-weights").replaceChildren(...state.goals.map(goal => {
      const row = slider(goal.name, goal.weight, v => { goal.weight = v; });
      const [label, range] = row.children;
      range.setAttribute("aria-label", `Weight for ${goal.name}`);
      label.replaceWith(el("input", { value: goal.name, maxLength: 60, "aria-label": "Goal name", onchange: event => {
        goal.name = event.target.value.trim() || goal.name;
        event.target.value = goal.name;
        range.setAttribute("aria-label", `Weight for ${goal.name}`);
        renderForm();
        update();
      } }));
      return row;
    }));
    $("score-weights").replaceChildren(...Object.keys(names).map(key => slider(names[key], state.weights[key], v => { state.weights[key] = v; })));
  }

  // Capture form
  function choice(options, value, props = {}) {
    const node = el("select", props, ...options.map(([v, name]) => el("option", { value: v }, name)));
    node.value = value;
    return node;
  }
  const field = (label, control, hint) => el("label", { class: "field" }, el("span", {}, label), control, hint ? el("small", {}, hint) : null);
  const group = (title, hint, ...children) => el("fieldset", {}, el("legend", {}, title), hint ? el("p", { class: "muted" }, hint) : null, ...children);
  const scale = (low, high, from) => Array.from({ length: 6 - from }, (_, i) => {
    const v = i + from;
    return [v, v === from ? `${v}: ${low}` : v === 5 ? `5: ${high}` : String(v)];
  });

  function renderForm() {
    const divisions = [...new Set(window.SampleData.ideas.map(idea => idea.division))];
    const ratings = (parts, prefix, options, value) => el("div", { class: "columns" },
      ...parts.map(part => field(part.name, choice(options, value, { name: `${prefix}.${part.key}` }))));
    $("idea-form").replaceChildren(
      group("The problem", null,
        field("Idea name", el("input", { name: "name", required: true, maxLength: 60 })),
        field("What goes wrong today, and for whom?", el("textarea", { name: "problem", required: true, rows: 3, maxLength: 400 }), "Leave the technology out. If you can't, the idea may be a tool looking for a problem."),
        el("div", { class: "columns" },
          field("Division", choice(divisions.map(d => [d, d]), divisions[0], { name: "division" })),
          field("Where the idea came from", choice([["Strategy", "A strategic goal"], ["Process", "A process review"], ["People", "Staff or customers"], ["Supplier", "A supplier or trend"]], "Process", { name: "source" })),
          field("Effort in person-months", el("input", { name: "effort", type: "number", min: 1, max: 60, value: 4, required: true })))),
      group("Impact", "If you don't have today's number yet, leave these four boxes empty. The idea is kept, but it can't be funded until you measure it.",
        el("div", { class: "columns" },
          field("What will change?", el("input", { name: "metric.name", maxLength: 60, placeholder: "Hours to review a lease" })),
          field("Unit", el("input", { name: "metric.unit", maxLength: 20, placeholder: "hours" })),
          field("Today", el("input", { name: "metric.baseline", type: "number", step: "any" })),
          field("Target", el("input", { name: "metric.target", type: "number", step: "any" }))),
        ratings(E.OUTCOMES, "impact", scale("none", "transforms it", 0), 0),
        field("What proof is there?", choice(Object.entries(E.EVIDENCE).map(([k, v]) => [k, v.name]), "assumed", { name: "evidence" }))),
      group("Strategic goals", "How much does the idea contribute to each goal?",
        ratings(state.goals, "goals", [[0, "Not at all"], [1, "Indirectly"], [2, "Directly"], [3, "The goal depends on it"]], 0)),
      group("Feasibility", null, ratings(E.FEASIBILITY, "feasibility", scale("very weak", "ready today", 1), 3)),
      group("Risk", "Rate the risk as if no controls were in place.", ratings(E.RISK, "risk", scale("very low", "very high", 1), 3)),
      group("Responsible AI checks", null,
        el("div", { class: "checks" }, ...E.CHECKS.map(check => el("label", {}, el("span", {}, check.name, el("small", {}, check.question)),
          choice(E.CHECK_STATES.map((name, i) => [i, name]), 0, { name: `checks.${check.key}` })))),
        el("br"),
        el("label", { class: "confirm" }, el("input", { type: "checkbox", name: "redLine" }),
          el("span", {}, "This idea crosses a red line. Examples: it manipulates people, scores their social behaviour, or infers employees' emotions."))),
      el("div", { class: "actions" }, el("button", { class: "primary", type: "submit" }, "Score this idea")));
  }

  function readForm(form) {
    const data = new FormData(form);
    const idea = { id: `U${Date.now()}`, own: true, impact: {}, goals: {}, feasibility: {}, risk: {}, checks: {} };
    ["name", "problem", "division", "source", "evidence"].forEach(key => { idea[key] = data.get(key).trim(); });
    idea.effort = Number(data.get("effort"));
    ["impact", "goals", "feasibility", "risk", "checks"].forEach(section => {
      [...data.keys()].filter(key => key.startsWith(`${section}.`))
        .forEach(key => { idea[section][key.split(".")[1]] = Number(data.get(key)); });
    });
    const number = key => data.get(key) === "" ? null : Number(data.get(key));
    idea.metric = { name: data.get("metric.name").trim(), unit: data.get("metric.unit").trim(), baseline: number("metric.baseline"), target: number("metric.target") };
    idea.redLine = data.get("redLine") ? "Marked as crossing a responsible AI red line when it was captured." : null;
    return idea;
  }

  function csvCell(value) {
    let text = String(value ?? "");
    // Stops spreadsheets from running typed-in text as a formula.
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const heads = ["Rank", "Idea", "Division", "Problem", "Source", "Decision", "Reason", "Priority", "Impact", "Strategic goals", "Feasibility", "Risk tier", "Remaining risk", "Person-months", "Holds up", "Measure", "Unit", "Today", "Target"];
    const lines = result.rows.map(row => {
      const m = row.idea.metric || {};
      return [row.rank, row.idea.name, row.idea.division, row.idea.problem, row.idea.source, row.decision, row.reason,
        ...[row.priority, row.parts.impact, row.parts.goals, row.parts.feasibility].map(v => Number(v.toFixed(1))), row.tier, Number(row.residual.toFixed(1)),
        row.idea.effort, result.stability[row.idea.id], m.name, m.unit, m.baseline, m.target];
    });
    const csv = [heads, ...lines].map(line => line.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    el("a", { href: url, download: "ai-ideas-ranked.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function show(view) {
    document.querySelectorAll(".view").forEach(node => { node.hidden = node.id !== view; });
    document.querySelectorAll("[data-view]").forEach(node => node.setAttribute("aria-pressed", String(node.dataset.view === view)));
    hideTip();
  }

  document.querySelectorAll("[data-view]").forEach(node => node.addEventListener("click", () => show(node.dataset.view)));
  $("division").addEventListener("change", () => {
    if (!shown().some(row => row.idea.id === selected)) selected = shown()[0].idea.id;
    renderPortfolio();
  });
  $("capacity").addEventListener("input", event => { state.capacity = Number(event.target.value); update(); });
  $("export").addEventListener("click", exportCsv);

  // Resetting removes captured ideas, so it takes a second click.
  $("reset").addEventListener("click", () => {
    const button = $("reset");
    if (!button.dataset.armed) {
      button.dataset.armed = "true";
      button.textContent = "Click again to reset";
      setTimeout(() => { delete button.dataset.armed; button.textContent = "Reset to sample"; }, 4000);
      return;
    }
    delete button.dataset.armed;
    button.textContent = "Reset to sample";
    state = sample();
    selected = null;
    renderSettings();
    update();
  });

  $("idea-form").addEventListener("submit", event => {
    event.preventDefault();
    const idea = readForm(event.target);
    state.ideas.push(idea);
    selected = idea.id;
    $("division").value = "";
    event.target.reset();
    renderForm();
    update();
    show("portfolio");
    $("detail").scrollIntoView({ block: "nearest" });
  });

  renderSettings();
  renderForm();
  update();
})();

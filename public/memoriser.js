import fixture from "./memoriser.json" with { type: "json" };
const { train, validation, controls } = fixture;
for (const list of [train, validation]) {
  list.forEach(Object.freeze);
  Object.freeze(list);
}
const names = ["Majority", "Seven neighbours", "One neighbour"];
const sizes = [16, 32, 64, 96];
const original = "scores = training",
  reference = "scores = validation";
const percent = (n, d) => +((100 * n) / d).toFixed(1) + "%";
const score = (n, d) => n + " / " + d + " · " + percent(n, d);
export function fit(rows, model) {
  if (
    ![0, 1, 2].includes(model) ||
    !Array.isArray(rows) ||
    rows.length < (model === 1 ? 7 : 1) ||
    rows.some((r) => ![0, 1].includes(r.y) || !Number.isInteger(r.x))
  )
    throw Error(
      "Use enough training rows with integer features and binary labels.",
    );
  const examples = rows.map(({ x, y, id }) => ({ x, y, id }));
  const majority =
    examples.filter((r) => r.y === 1).length > examples.length / 2 ? 1 : 0;
  return (x) => {
    if (!Number.isInteger(x)) throw Error("Supply an integer shot index.");
    if (model === 0) return majority;
    const voters = examples
      .slice()
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
      .slice(0, model === 1 ? 7 : 1);
    return Number(voters.reduce((sum, r) => sum + r.y, 0) > voters.length / 2);
  };
}
function hits(classifier, rows) {
  if (!rows.length || rows.some((r) => ![0, 1].includes(r.y)))
    throw Error("Scoring needs nonempty labelled rows.");
  return rows.filter((r) => classifier(r.x) === r.y).length;
}
export function run(size) {
  if (!sizes.includes(size)) throw Error("Unknown training size.");
  const subset = train.slice(0, size);
  const fitted = names.map((_, i) => fit(subset, i));
  return {
    size,
    training: fitted.map((f) => hits(f, subset)),
    validation: fitted.map((f) => hits(f, validation)),
  };
}
const series = sizes.map(run);
const full = series.at(-1);
const winner = full.validation.indexOf(Math.max(...full.validation));
export function parse(body) {
  const match = /^ *scores *= *(training|validation) *$/.exec(body);
  if (!match)
    throw Error(
      "Assign one list to scores. Use training or validation and one = sign. The test set is unavailable.",
    );
  return match[1];
}
const lines = (body) => [
  "best = 0",
  "for i in range(1, len(training)):",
  "    " + body,
  "    if scores[i] > scores[best]:",
  "        best = i",
  "print(best)",
];
export function simulate(body, run = full) {
  const key = parse(body);
  const history = [];
  let best = 0,
    i = null,
    scores = null;
  const push = (line, info, output = null) =>
    history.push({ line, info, best, i, scores, output });
  push(1, "Start with candidate 0. No scores have been compared yet.");
  for (let j = 1; j < run.training.length; j++) {
    i = j;
    push(2, "Take index " + i + " from range.");
    scores = run[key];
    push(3, "Read the " + key + " list of correct counts.");
    const better = scores[i] > scores[best];
    push(
      4,
      scores[i] +
        " > " +
        scores[best] +
        " is " +
        (better ? "True. Enter the block." : "False. Keep the current winner."),
    );
    if (better) {
      best = i;
      push(5, "Save index " + best + " as the new winner.");
    }
  }
  push(2, "No further candidates. Leave the loop.");
  push(6, "Print the winning index.", String(best));
  return history;
}
export function verify(body) {
  return controls.map((t) => {
    const history = simulate(body, t);
    const got = history
      .filter((v, j) => v.line === 2 && j > 1)
      .map((v) => v.best);
    return { ...t, got, ok: t.expected.every((v, i) => v === got[i]) };
  });
}
function passed(c) {
  try {
    return c.tests.at(-1)?.body === c.body && verify(c.body).every((t) => t.ok);
  } catch {
    return false;
  }
}
const selected = (c) =>
  c.trace === "broken" ? original : c.trace === "fixed" ? reference : c.body;
export const steps = (c) => simulate(selected(c));
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.sample = 2;
  c.size = 96;
  // Commit a test stream at attempt creation, without generating any test labels.
  do {
    c.seed = crypto.getRandomValues(new Uint32Array(1))[0];
  } while ([705, 1705].includes(c.seed));
}
const manual = (c) =>
  c.notes.accuracy?.trim() === "70" && c.notes.gap?.trim() === "30";
const explored = (c) =>
  [0, 1, 2].every((i) => c.experiments.includes(i + "-96")) &&
  c.experiments.some((v) => !v.endsWith("-96"));
export const levels = (c) => [
  passed(c) ? 4 : 0,
  manual(c) ? 4 : 0,
  c.lock && explored(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
function blocker(c) {
  if (c.mode === 3) return "Free experiments use development data only.";
  if (!manual(c)) return "Check both calculations in Evidence Laboratory.";
  if (!explored(c))
    return "Log all three models at 96 shots and one smaller run in Evidence Laboratory.";
  if (!c.notes.prediction?.trim())
    return "Write a prediction in Evidence Laboratory.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original selector to its printed output and record your diagnosis.";
  if (!passed(c)) return "Pass the selector checks in Repair Workshop.";
  if (!c.notes.reason?.trim())
    return "Explain the selection before locking it.";
  return "";
}
const allowedSeed = (n) =>
  Number.isInteger(n) && n >= 0 && n < 2 ** 32 && ![705, 1705].includes(n);
export function restore(c) {
  if (
    !allowedSeed(c.seed) ||
    ![0, 1, 2].includes(c.sample) ||
    !sizes.includes(c.size) ||
    c.experiments.some((x) => !/^[012]-(16|32|64|96)$/.test(x)) ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length
  )
    throw Error("Invalid shot experiment.");
  if (
    c.lock !== undefined &&
    (c.lock?.model !== winner ||
      c.lock.size !== 96 ||
      c.lock.seed !== c.seed ||
      c.lock.body !== c.body ||
      blocker(c))
  )
    throw Error("Invalid selection lock.");
  if (
    c.final !== undefined &&
    (!c.lock || !Number.isInteger(c.final) || c.final < 0 || c.final > 40)
  )
    throw Error("Invalid final result.");
  c.done = Boolean(
    c.done && c.final !== undefined && c.notes.explanation?.trim(),
  );
}
// Same synthetic population as memoriser.py. Independent shots, no players or time series.
export function generate(seed, size) {
  if (!allowedSeed(seed) || !Number.isInteger(size) || size <= 0 || size > 96)
    throw Error("Invalid stream.");
  const draw = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: size }, (_, i) => {
    const x = Math.floor(draw() * 1000000);
    return { id: "F" + (i + 1), x, y: Number(x >= 500000 !== draw() < 0.17) };
  });
}
export function action(c, a) {
  if (a === "memoriseFinish") {
    if (c.final === undefined || !c.notes.explanation?.trim())
      return "Run the locked test and explain its limits first.";
    c.done = true;
    return "✓ Case saved. Written reasoning awaits review.";
  }
  if (a === "finalTest") {
    if (!c.lock || c.final !== undefined)
      return "A locked choice permits one test only.";
    const predict = fit(train, c.lock.model);
    c.final = hits(predict, generate(c.lock.seed, 40));
    return "Final result saved. The choice remains locked.";
  }
  if (/^candidate[012]$/.test(a)) {
    c.sample = Number(a.at(-1));
    return "";
  }
  if (/^size(16|32|64|96)$/.test(a)) {
    c.size = Number(a.slice(4));
    return "";
  }
  if (c.lock) return;
  if (a === "logRun") {
    const entry = c.sample + "-" + c.size;
    if (!c.experiments.includes(entry)) c.experiments.push(entry);
    return "Logged " + names[c.sample] + " at " + c.size + " shots.";
  }
  if (a === "gapCheck")
    return manual(c)
      ? "✓ Both calculations agree."
      : "Divide 28 by 40 and multiply by 100. Subtract that percentage from 100 for the gap.";
  if (a === "selectorTests") {
    let ok = false;
    try {
      ok = verify(c.body).every((t) => t.ok);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "lockModel") {
    const message = blocker(c);
    if (message) return message;
    const model = simulate(c.body).at(-1).best;
    c.lock = { model, size: 96, body: c.body, seed: c.seed };
    return "Choice locked. The test has not run yet.";
  }
}
function chart(model) {
  const x = (n) => 44 + 3 * n,
    y = (v) => 174 - 1.5 * v;
  const rows = series.map((r) => [
    r.size,
    (100 * r.training[model]) / r.size,
    (100 * r.validation[model]) / 40,
  ]);
  return `<figure class="curve"><figcaption>${names[model]} · accuracy (%)</figcaption>
 <svg viewBox="0 0 360 205" role="img" aria-label="Learning curves. Exact values follow in the table.">
 ${[0, 25, 50, 75, 100].map((v) => `<text x="34" y="${y(v) + 4}" text-anchor="end">${v}</text><path d="M44 ${y(v)}H344" stroke="#394351"/>`).join("")}
 ${rows.map(([n]) => `<text x="${x(n)}" y="195" text-anchor="middle">${n}</text>`).join("")}
 ${[1, 2].map((j) => `<g stroke="${j === 1 ? "#68d7ef" : "#ffb34e"}" stroke-width="2.5" fill="#101620"><polyline fill="none" stroke-dasharray="${j === 1 ? "none" : "6 4"}" points="${rows.map((r) => x(r[0]) + "," + y(r[j])).join(" ")}"/>${rows.map((r) => (j === 1 ? `<circle cx="${x(r[0])}" cy="${y(r[j])}" r="4"/>` : `<rect x="${x(r[0]) - 4}" y="${y(r[j]) - 4}" width="8" height="8"/>`)).join("")}</g>`).join("")}</svg>
 <div>Training shots →</div><p><b>○ Training</b> &nbsp; <span class="tag">□ VALIDATION</span></p></figure>
 <table><caption>Browser fits · correct / total</caption><thead><tr><th>Shots</th><th>Training</th><th>Validation</th></tr></thead><tbody>${series.map((r) => `<tr><th>${r.size}</th><td>${score(r.training[model], r.size)}</td><td>${score(r.validation[model], 40)}</td></tr>`).join("")}</tbody></table>
 <p>Right means more training shots. Higher means a larger correct share. Each point uses the first indicated number of training rows and the same 40 validation shots. Lines connect measured points only. One split cannot show whether the pattern will repeat. Validation can beat training on a small or easier sample.</p>`;
}
function raw(rows, label) {
  return `<details><summary>${label} · ${rows.length} shots</summary><table><caption>Independent synthetic events · goal 1, miss 0</caption><thead><tr><th>ID</th><th>Shot index</th><th>Goal</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.id}</td><td>${r.x}</td><td>${r.y}</td></tr>`).join("")}</tbody></table></details>`;
}
function lesson(code, next) {
  return `<section><div class="tag">01 / THREE SEPARATE JOBS</div><h2>Practice, rehearsal and match day</h2><p>Imagine practising the same penalty kicks every day. Repeating them perfectly tells you little about unfamiliar shots. Generalisation means performing well on new examples.</p>
 <ol><li><b>Training</b> supplies examples the classifier learns from. A classifier assigns a label, here goal or miss.</li><li><b>Validation</b> compares candidates on different shots. Use this evidence to make your choice. Repeated choices can gradually tailor your system to this set.</li><li><b>Final test</b> estimates performance after the choice is fixed. Tuning on that result would turn the test into more validation data.</li></ol></section>
 <section><div class="tag">02 / LEARNING FROM EXAMPLES</div><h2>Find the closest shot</h2><p>The shot index is a fictional measurement, not a row position. Larger numbers tend to indicate better chances. Similar shots can have different outcomes.</p>
 ${code("shots = [20, 75]\ngoals = [0, 1]\nnew = 70\ndistance = abs(new - shots[1])\nprint(distance)")}
 <p>Lines 1 and 2 store measurements and matching labels in lists. Line 3 supplies an unfamiliar measurement. On line 4, [1] selects the second measurement, 75. Subtract to get −5. The function abs removes the sign so distance is never negative. Line 5 displays 5. The other distance is 50. The closest shot had label 1, so predict goal.</p>
 <p>Fitting a nearest-neighbour model stores the training examples. For seven neighbours, sort by distance and take a vote. Four or more goals wins. For the simplest model, ignore distance and predict the most common training label for every shot. Ties here predict miss.</p></section>
 <section><div class="tag">03 / READ THE GAP</div><h2>What would count as evidence?</h2>
 <p>A very simple rule may miss the pattern even in practice. Weak scores on both sets suggest underfitting. A very flexible rule can copy individual mistakes. A strong training score with weaker validation suggests overfitting. A gap alone cannot identify its cause.</p>
 <p>Example · 9 of 10 correct in training gives 90%. Six of ten on validation gives 60%. Subtract the percentages to get a gap of 30 percentage points.</p>
 ${code("training = 9 / 10\nvalidation = 6 / 10\ngap = (training - validation) * 100\nprint(gap)")}
 <p>The first two divisions give shares as floats. The parentheses make subtraction happen before multiplication by 100. Print displays about 30. A tiny extra decimal can appear because Python stores approximations of some fractions.</p>${next("Evidence", "Compare the learning curves")}</section>`;
}
function leaderboard() {
  return `<table><caption>Live browser scores · full training set</caption><thead><tr><th>Index · Model</th><th>Train / 96</th><th>Validate / 40</th></tr></thead><tbody>${names.map((name, i) => `<tr><th>${i} · ${name}</th><td>${full.training[i]}</td><td>${full.validation[i]}</td></tr>`).join("")}</tbody></table>
 <p>Each column uses one fixed number of shots, so rank by correct counts within a column. Use percentages to compare across columns.</p>`;
}
function checks(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const rows = verify(c.body);
    return `<h3>${passed(c) ? "✓ Selection checks passed" : "Review failed checks"}</h3>
 <p>Each check compares your running best indexes to recorded Python after both comparisons. Keep the earlier candidate on a tie. These controls contain no final test scores.</p>
 ${rows.map((r, j) => `<details><summary class="${r.ok ? "good" : "bad"}">${r.ok ? "✓" : "×"} ${j ? "Control " + j : "Incident"} · selected index ${r.got.at(-1)}</summary><p>Training [${r.training}] · Validation [${r.validation}]</p><p>Expected [${r.expected}] · Got [${r.got}]</p></details>`).join("")}
 <p>Original · ${names[controls[0].original.at(-1)]} → Edit · ${names[rows[0].got.at(-1)]}. Only the choice changes. No predictions were rewritten.</p>`;
  } catch (e) {
    return e.message;
  }
}
function investigation(c, { btn, code, note, next, feedback }) {
  const r = series.find((t) => t.size === c.size);
  const query = validation[0];
  const subset = train.slice(0, c.size);
  const nearest = subset
    .slice()
    .sort((a, b) => Math.abs(a.x - query.x) - Math.abs(b.x - query.x))
    .slice(0, c.sample === 1 ? 7 : 1);
  return `<section><div class="tag">CONTROLLED EXPERIMENT</div><h2>Which model travels well?</h2>
 <p>These are real browser fits on synthetic data. Switch models at 96 shots, then change sample size for one model. Log all three full runs and one smaller run.</p>
 ${c.lock ? "<p>Selection locked. You can still review the development curves.</p>" : ""}<div class="actions">${names.map((n, i) => btn("candidate" + i, n, c.sample === i ? "selected" : "", 'aria-pressed="' + (c.sample === i) + '"')).join("")}</div>
 <div class="actions">${sizes.map((n) => btn("size" + n, n + " shots", n === c.size ? "selected" : "", 'aria-pressed="' + (n === c.size) + '"')).join("")}</div>
 <h3>${names[c.sample]} · ${c.size} shots</h3><p>Training ${score(r.training[c.sample], c.size)}<br>Validation ${score(r.validation[c.sample], 40)}</p>
 ${c.lock ? "" : btn("logRun", "Log this run", "primary")} <span role="status">${feedback.startsWith("Logged") ? feedback : ""}</span>
 <details><summary>Inspect one prediction · V1</summary>
 <p>Shot index ${query.x}. ${c.sample === 0 ? "Count all training goals · " + subset.filter((t) => t.y).length + " of " + subset.length + "." : "Closest training votes, shown as ID, distance and label."}</p>
 ${c.sample === 0 ? "" : code(nearest.map((t) => t.id + " · " + Math.abs(t.x - query.x) + " · " + t.y).join("\n"))}
 <p>Prediction ${fit(subset, c.sample)(query.x)} · observed ${query.y}. The observation is used for checking only. A single shot cannot establish generalisation.</p></details>
 ${chart(c.sample)}
 <details><summary>Run log · ${c.experiments.length} configurations</summary>${c.experiments
   .map((x) => {
     const [m, n] = x.split("-").map(Number),
       row = series.find((r) => r.size === n);
     return (
       "<p>" +
       names[m] +
       " · training " +
       score(row.training[m], n) +
       " · validation " +
       score(row.validation[m], 40) +
       "</p>"
     );
   })
   .join("")}</details>
 <details><summary>Inspect data and split</summary><p>Independent synthetic shots. No repeated player groups or time ordering. The generator assigns goals more often above a shot index of 500000 and flips the outcome with probability 17%. Only training observations are available to the fit. Seeds are starting numbers that reproduce the same sequence.</p><p>Training seed 705 · validation seed 1705 · final seed fixed privately for this attempt.</p>${raw(train, "Training")}${raw(validation, "Validation")}</details></section>
 <section><h2>Check the reported 100%</h2>${leaderboard()}
 ${c.mode === 0 ? "<p>A training shot can be its own nearest neighbour. Compare the full one-neighbour scores. Divide validation hits by 40 before working out the gap.</p>" : ""}
 ${
   c.lock
     ? "<p>Calculations recorded before lock.</p>"
     : `<div class="tally">${[
         ["accuracy", "One neighbour · validation %"],
         ["gap", "Training minus validation · percentage points"],
       ]
         .map(
           ([k, label]) =>
             `<label>${label}<input data-note="${k}" value="${/^[0-9]{1,3}$/.test(c.notes[k] || "") ? c.notes[k] : ""}" maxlength="3" inputmode="numeric"></label>`,
         )
         .join("")}</div>
 ${btn("gapCheck", "Check calculations")}<p role="status" id="reconcile">${feedback.startsWith("Logged") ? "" : feedback}</p>
 ${code(lines(original).join("\n"))}<p>best holds a candidate index. range starts at 1 because candidate 0 is already the provisional winner. len gives 3 and the stop is excluded. Each indented assignment chooses a list. A strict &gt; compares two entries. Only a higher count replaces best. A tie keeps the earlier choice.</p>
 ${note("prediction", "Which index will print? Would you trust it on new shots?")}`
 }${next("Debugger", "Trace the selector")}</section>`;
}
function debuggerView(c, { btn, code, note, next, timer, speed, esc }) {
  const history = steps(c),
    v = history[c.step],
    old = history[c.step - 1];
  const first = parse(selected(c)) === "training" && c.step >= 2;
  return `<section><h2>Trace the winning index</h2><p>Browser simulation on full runs. Select a line for a breakpoint after it runs. The highlighted line has just run.</p>
 ${code("training = [" + full.training.join(", ") + "]\nvalidation = [" + full.validation.join(", ") + "]")}
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference", c.trace === "fixed" ? "selected" : "") : ""}</div>
 <div class="trace">${lines(selected(c))
   .map((l, i) =>
     btn(
       "line" + (i + 1),
       (c.points.includes(i + 1) ? "● " : "  ") + (i + 1) + "  " + esc(l),
       v.line === i + 1 ? "current" : "",
       'aria-pressed="' + c.points.includes(i + 1) + '"',
     ),
   )
   .join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", c.step === history.length - 1 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", c.step === history.length - 1 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${c.step + 1} / ${history.length} · ${v.info}</p>${first ? '<p class="bad">First divergence at line 3. The selected scores describe shots already used to fit the models.</p>' : ""}</div>
 ${code("i (int) · " + (old?.i ?? "—") + " → " + (v.i ?? "—") + "\nbest (int) · " + (old?.best ?? "—") + " → " + v.best + " · " + names[v.best] + "\nscores (list) · " + (v.scores ? "[" + v.scores.join(", ") + "]" : "—") + "\nPrinted · " + (v.output ?? "—"))}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, j) => btn("jump" + j, j + 1 + " · " + t.info))
   .join("")}</details>
 ${c.lock ? "" : note("diagnosis", "Explain why one neighbour can memorise and why the majority rule may underfit. What is wrong with selection?")}${next("Repair", "Inspect the ranking rule")}</section>`;
}
export function page(c, ui) {
  const { btn, link, next, code, note, feedback, esc } = ui;
  switch (c.page) {
    case "Desk":
      return `<article class="hero stadium"><div class="tag">CASE 006 &nbsp; / &nbsp; FOOTBALL LAB</div><h1>The Memoriser</h1><p>A goal predictor claims a perfect record. Its 96 practice shots double as its score sheet. Will the winning model cope with unfamiliar shots?</p><div class="actions">${next(c.lock ? "Model" : c.mode >= 2 ? "Evidence" : "Start", c.lock ? "Review locked choice" : "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Match report · one neighbour</h2><p>The classifier copies the outcome of the closest practice shot. A goal is 1. A miss is 0.</p>
 <div class="scoreline"><span>Training</span><div><div class="bar" style="width:${percent(full.training[2], 96)}"></div></div><b>${full.training[2]} / 96</b></div>
 <div class="scoreline"><span>Validation</span><div><div class="bar" style="width:${percent(full.validation[2], 40)}"></div></div><b>${full.validation[2]} / 40</b></div>
 <p>Bar length shows correct predictions divided by all shots in each set, from 0 to 100%. The browser fitted the model on synthetic training shots. The gap calls for investigation. It cannot tell us the final test score.</p>${link("Evidence", "Compare models")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(code, next);
    case "Evidence":
      return investigation(c, ui);
    case "Debugger":
      return debuggerView(c, ui);
    case "Repair":
      return `<section><h2>Repair model selection</h2><p>Change line 3 only. Keep the tie rule and candidate order fixed. The local browser interpreter accepts a single assignment to scores using training or validation. Indentation is supplied.</p>${code(lines(original).join("\n"))}
 ${c.lock ? code(c.body) : `${note("edit", "Your line 3")}${btn("selectorTests", "Check selection", "primary")} ${btn("inspect", "Trace edit")} ${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}`}
 ${[
   "Ask which shots the model has seen before.",
   "The final test must stay out of ranking.",
   "Use the rehearsal scores to compare candidates.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join(
     "",
   )}${c.help === 4 ? "<h3>Verified reference</h3>" + code(lines(reference).join("\n")) : ""}
 <div id="memoriseResults" role="status">${checks(c)}</div>${next("Model", "Review the choice")}</section>`;
    case "Model":
      return `<section><h2>Final evaluation</h2>${leaderboard()}
 ${
   c.lock
     ? `<p>Locked · ${names[c.lock.model]} trained on 96 shots. The fitted rule and selection are frozen.</p><p>${esc(c.notes.reason)}</p>
 ${
   c.final === undefined
     ? btn("finalTest", "Run final test once", "primary")
     : `<h2>Final test · ${score(c.final, 40)}</h2><p>Validation · ${score(full.validation[c.lock.model], 40)}. Final seed ${c.seed}. The browser generated 40 separate shots and scored only the locked rule. This is a saved result. Reloading does not score again.</p>
 <p>One shot changes the result by 2.5 percentage points. A different sample might change it again. The estimate applies to this synthetic population. Keep unfavourable results too.</p>
 ${note("explanation", "Compare validation and test. What remains uncertain? Why avoid tuning on this result?")}${btn("memoriseFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}`
 }`
     : `<p>Use all 96 training shots. Choose the most validation hits and keep the first candidate in a tie. Locking freezes the repaired selector and your development work. One separate 40-shot test follows. Do not retry for a better score.</p>
 ${passed(c) ? "<h3>Proposed · " + names[simulate(c.body).at(-1).best] + "</h3>" : ""}
 ${note("reason", "Justify the model choice using the curves. What might explain the gap besides complexity?")}
 ${c.mode === 3 ? "Practice only · no final test" : btn("lockModel", "Lock choice", "primary")}`
 }
 <p id="memoriseStatus" role="status">${feedback}</p>${link("Evidence", "Review runs")} ${link("Repair", "Review selector")}</section>`;
  }
}

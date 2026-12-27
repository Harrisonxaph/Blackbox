import data from "./attribution.json" with { type: "json" };
import { playback } from "./playback.js";
const { backgrounds, flights, audit, trials } = data;
for (const group of [...backgrounds, flights]) {
  group.forEach(Object.freeze);
  Object.freeze(group);
}
const original = "total = base + abs(distance) + abs(cargo)";
const reference = "total = base + distance + cargo";
const names = ["Mixed", "Full loads"];
const sign = (n) => (n > 0 ? "+" + n : String(n));
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
export function predict(row) {
  if (
    !Array.isArray(row) ||
    row.length !== 2 ||
    !row.every(Number.isInteger) ||
    row[0] < 1 ||
    row[0] > 6 ||
    row[1] < 0 ||
    row[1] > 2
  )
    throw Error("Choose 1–6 whole kilometres and 0–2 whole packs.");
  return 10 + 2 * row[0] + 4 * row[1];
}
export function explain(row, bg) {
  const output = predict(row);
  if (!Array.isArray(bg) || !bg.length)
    throw Error("Choose a nonempty reference group.");
  const base = mean(bg.map(predict));
  const parts = [2, 4].map((w, j) => w * (row[j] - mean(bg.map((r) => r[j]))));
  return { base, parts, output };
}
export function globalMean(bg) {
  const values = flights.map((row) => explain(row, bg).parts);
  return [0, 1].map((j) => mean(values.map((pair) => Math.abs(pair[j]))));
}
export function parse(body) {
  if (!/^[ \t]*total[ \t]*=/.test(body))
    throw Error("Assign the result to total with a single equals sign.");
  const terms = body.slice(body.indexOf("=") + 1).split("+");
  if (terms.length !== 3 || /[\r\n]/.test(body))
    throw Error("Add three terms on one line.");
  const ops = terms.map((t) => {
    const m =
      /^(?:(base|distance|cargo)|abs[ \t]*\([ \t]*(base|distance|cargo)[ \t]*\))$/.exec(
        t.trim(),
      );
    if (!m)
      throw Error(
        "Use base, distance or cargo. Only abs with parentheses is supported.",
      );
    return { name: m[1] || m[2], absolute: !!m[2] };
  });
  if (new Set(ops.map((t) => t.name)).size !== 3)
    throw Error("Include each of the three names once.");
  return ({ base, parts: [distance, cargo] }) => {
    const values = { base, distance, cargo };
    return ops.reduce(
      (sum, t) =>
        sum + (t.absolute ? Math.abs(values[t.name]) : values[t.name]),
      0,
    );
  };
}
function verify(body) {
  const run = parse(body);
  return [...audit, ...trials].map((group) =>
    group.contributions.every(
      (parts, i) => run({ base: group.base, parts }) === group.outputs[i],
    ),
  );
}
const passed = (c) =>
  c.tests.at(-1)?.body === c.body &&
  c.tests.at(-1).ok &&
  verify(c.body).every(Boolean);
const hand = (c) =>
  ["baseline", "km", "packs"].every(
    (key, i) => c.notes[key]?.trim() && Number(c.notes[key]) === [20, -2, 4][i],
  );
const compared = (c) =>
  ["02", "12", "01"].every((id) => c.experiments.includes(id));
const globalOK = (c) => Number(c.notes.fleet) === audit[0].importance[0];
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!hand(c) || !c.notes.prediction?.trim())
    return "Complete the three calculations and predict the panel output in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to print and explain the mismatch.";
  if (!passed(c)) return "Verify the current repair.";
  if (!compared(c))
    return "Log two packs with both backgrounds and one pack with Mixed.";
  if (!globalOK(c)) return "Average the four distance magnitudes under Mixed.";
  if (!c.notes.explanation?.trim())
    return "Explain the two rankings and the limits of the what-if test.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  hand(c) && globalOK(c) ? 4 : 0,
  compared(c) && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.bg = 0;
  c.load = 2;
}
export function restore(c) {
  if (
    ![0, 1].includes(c.bg) ||
    ![0, 1, 2].includes(c.load) ||
    !c.experiments.every((x) => /^[01][012]$/.test(x)) ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length
  )
    throw Error("Invalid flight investigation.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "attrMath") {
    if (Number(c.notes.baseline) !== 20)
      return "Average all four reference predictions. The fixed 10 Wh alone is not the baseline.";
    if (Number(c.notes.km) !== -2)
      return "Subtract the average distance from the incident distance before multiplying by 2.";
    return hand(c)
      ? "✓ All three values match SHAP."
      : "Subtract the average pack count from two and multiply by 4.";
  }
  if (a === "attrTests") {
    let ok = false;
    try {
      ok = verify(c.body).every(Boolean);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (/^bg[01]$/.test(a)) {
    c.bg = Number(a.at(-1));
    return "";
  }
  if (/^load[012]$/.test(a)) {
    c.load = Number(a.at(-1));
    return "";
  }
  if (a === "logAttr") {
    const id = String(c.bg) + c.load;
    if (!c.experiments.includes(id)) c.experiments.push(id);
    return "Logged " + names[c.bg] + " · " + c.load + " packs";
  }
  if (a === "meanAttr")
    return globalOK(c)
      ? "✓ Distance averages 4 Wh in magnitude."
      : "Drop the signs for this summary only. Add all four distance sizes and divide by four.";
  if (a === "attrFinish") {
    const reason = remaining(c);
    c.done = !reason;
    return reason || "✓ Case saved. Written reasoning awaits review.";
  }
}
export function steps(c) {
  const body =
    c.trace === "proposal"
      ? c.body
      : c.trace === "fixed"
        ? reference
        : original;
  const sample = explain(flights[0], backgrounds[0]);
  const value = parse(body)(sample);
  return [
    ["base = 20.0", "base · float · mixed reference mean 20 Wh"],
    ["distance = -2.0", "distance · float · shorter route subtracts 2 Wh"],
    ["cargo = 4.0", "cargo · float · extra pack adds 4 Wh"],
    [body, "total · float · " + value + " Wh"],
    [
      "print(total)",
      "Output · " + value + ".0 Wh compared with 22 Wh from the model",
    ],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 4 ? value : null,
  }));
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / EXPLAIN ONE ESTIMATE</div><h2>Start with a typical flight</h2>
 <p>A watt-hour (Wh) measures energy. Imagine two reference flights estimated at 12 and 18 Wh. Their average prediction is a starting point called the baseline.</p>
 ${code("estimates = [12, 18]\nbase = sum(estimates) / len(estimates)\nprint(base)")}
 <p>Line 1 names a list of whole numbers. Brackets hold the list and the comma separates values. On line 2 sum adds them and len counts them. Division gives 30 ÷ 2 = 15.0. Line 3 displays that decimal. Without the division you would have the total instead of the mean.</p>
 <h3>Follow the direction</h3>
 ${code("Typical flight      15 Wh\nShorter route    ←   3 Wh\nHeavier load     →   1 Wh\nThis flight         13 Wh")}
 <p>Each feature, or model input, gets a share of the difference from the baseline. This share is an attribution. Left means subtract and right means add. Here 15 − 3 + 1 gives 13 Wh. This is a local explanation because it belongs to one flight.</p></section>
 <section><h2>How SHAP shares the difference</h2><p>SHAP uses Shapley values. Imagine adding inputs to an explanation one at a time. For two inputs we can add route first or cargo first. Average what each input adds across those orders. Missing inputs are filled from reference flights.</p>
 <p>Our estimate is a fixed sum with no interaction. Each extra kilometre adds 2 Wh regardless of cargo, so either order gives the same route contribution. With this independent background method, multiply the difference from the reference mean by the feature’s weight.</p>
 ${code("km = 4\nusual = 3\nchange = 2 * (km - usual)\nprint(change)")}
 <p>Store the actual and usual distances first. Parentheses force subtraction before * multiplies the difference by 2. Print shows +2 Wh. Reversing the subtraction reverses the explanation.</p></section>
 <section><h2>Summarise many flights</h2><p>For a global view, compare typical contribution sizes across a declared group. The same feature might add 3 Wh on one flight and subtract 3 on another.</p>
 ${code("first = -3\nsecond = 3\nsize = (abs(first) + abs(second)) / 2\nprint(size)")}
 <p>Store two signed contributions. abs returns the distance from zero, so both sizes are 3. Add first, then divide by two. The printed mean size is 3.0 Wh. This summary discards direction. It cannot tell you what happened on one flight.</p>${next("Evidence", "Audit flight A")}</section>`;
}
function population(bg) {
  return `<table><caption>${names[bg]} reference flights</caption><thead><tr><th>km</th><th>Packs</th><th>Wh</th></tr></thead><tbody>${backgrounds[bg].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${predict(r)}</td></tr>`).join("")}</tbody></table>`;
}
function evidence(c, { note, btn, code, feedback, next, link }) {
  return `<section><h2>Flight A · two kilometres, two packs</h2><p>Our fictional polar drone carries up to two optional sample packs. Its fixed linear model starts at 10 Wh, then adds 2 Wh per kilometre and 4 Wh per pack. All outputs and contributions use watt-hours.</p>
 ${code("km = 2\npacks = 2\nenergy = 10 + 2 * km + 4 * packs\nprint(energy)")}
 <p>The first lines set the two inputs. Multiply each by its weight before adding the fixed cost. The model prints 22. This prediction is separate from the explanation panel.</p>
 ${population(0)}
 <p>Each row counts equally. Average the Wh column. For each contribution subtract the reference column mean from the incident input and multiply by its weight.</p>
 ${c.mode === 0 ? "<p>Mixed flights average 3 km and 1 pack. Check the sign for the shorter route.</p>" : ""}
 ${note("baseline", "Mixed baseline (Wh)")}${note("km", "Distance contribution (signed Wh)")}${note("packs", "Cargo contribution (signed Wh)")}
 ${btn("attrMath", "Check against SHAP", "primary")}<p id="reconcile" role="status">${feedback}</p></section>
 <section><h2>Inspect the explanation panel</h2>${code(
   steps({ trace: "broken" })
     .map((t) => t.src)
     .join("\n"),
 )}
 <p>The first three lines store the baseline and the two contributions. The fourth combines them. Python evaluates the function calls before adding. The final line displays the result.</p>
 ${note("prediction", "What prints? Why might it differ from the 22 Wh estimate?")}${link("Start", "Review local and global explanations")}${next("Debugger", "Trace the panel")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body);
    return `<h3>${passed(c) ? "✓ Explanation checks passed" : "Review the reconstruction"}</h3>
 <p>Flight A · old panel 26 Wh → edit ${parse(c.body)(explain(flights[0], backgrounds[0]))} Wh. Model output stays at 22 Wh.</p>
 ${tests.map((ok, i) => `<p class="${ok ? "good" : "bad"}">${ok ? "✓" : "×"} ${names[i % 2]} · ${i < 2 ? "four audit flights" : "three feasible loads"}</p>`).join("")}
 <p>Each check adds the recorded SHAP terms with your expression and compares every total with the fixed model. Agreement checks the explanation arithmetic. It cannot verify the energy used in flight.</p>`;
  } catch (e) {
    return e.message;
  }
}
function workshop(c, { note, btn, code, next }) {
  return `<section><h2>Repair line 4</h2><p>Assign total by adding base, distance and cargo once each. The local interpreter accepts these names alone or wrapped in abs(). Check that your edit also handles negative cargo contributions.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${note("edit", "Your Python assignment")}</section></div>
 <div class="actions">${btn("attrTests", "Test reconstruction", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "Which input reduces the estimate?",
   "An absolute value loses direction.",
   "Keep both signed values when rebuilding one prediction.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(reference) : ""}
 <div id="attrResults" role="status">${results(c)}</div>${next("Model", "Compare explanations")}</section>`;
}
function bars(parts) {
  return parts
    .map(
      (v, i) =>
        `<p>${i ? "Cargo" : "Distance"} · ${sign(v)} Wh</p><div class="impact" aria-hidden="true"><span style="left:${50 + Math.min(0, v) * 6.25}%;width:${Math.abs(v) * 6.25}%"></span></div>`,
    )
    .join("");
}
function summary(id) {
  const bg = Number(id[0]),
    load = Number(id[1]),
    s = explain([2, load], backgrounds[bg]);
  return `<p>${names[bg]} · ${load} pack${load === 1 ? "" : "s"}<br>${s.base} (base) ${sign(s.parts[0])} (distance) ${sign(s.parts[1])} (cargo) = ${s.output} Wh</p>`;
}
function orders(bg, load) {
  const base = mean(bg.map(predict));
  const route = mean(bg.map(([, p]) => predict([2, p])));
  const cargo = mean(bg.map(([km]) => predict([km, load])));
  const end = predict([2, load]);
  return `<details><summary>Check both SHAP orders by hand</summary>
  <p>Start at the mean reference prediction. Replace one column in every reference row with the selected flight’s value. Average the new predictions. Then replace the other column too.</p>
  <table><caption>Browser averages in Wh</caption><thead><tr><th>First</th><th>Start</th><th>One input</th><th>Both</th></tr></thead>
  <tbody><tr><th>Route</th><td>${base}</td><td>${route}</td><td>${end}</td></tr>
  <tr><th>Cargo</th><td>${base}</td><td>${cargo}</td><td>${end}</td></tr></tbody></table>
  <p>Distance changes the first row by ${route} − ${base} and the second by ${end} − ${cargo}. Average the two changes to get ${sign((route - base + end - cargo) / 2)} Wh. For cargo, average the other two changes to get ${sign((cargo - base + end - route) / 2)} Wh. These numbers come from model comparisons. Actual energy use would require measurements.</p></details>`;
}
function lab(c, { note, btn, code, feedback, link }) {
  const bg = backgrounds[c.bg],
    s = explain([2, c.load], bg),
    importance = globalMean(bg);
  const choose = (prefix, options, current) =>
    options
      .map((name, i) =>
        btn(
          prefix + i,
          name,
          current === i ? "selected" : "",
          "aria-pressed=" + (current === i),
        ),
      )
      .join("");
  return `<section><div class="tag">LOCAL / FLIGHT A</div><h2>Change the comparison</h2>
 <p>Log the original two packs under Mixed. Switch to Full loads and log again without changing the flight. The background defines what counts as typical.</p>
 <div class="actions">${choose("bg", names, c.bg)}</div>${population(c.bg)}
 <h3>Try a counterfactual</h3><p>Ask what the model would predict with a different feasible input. Return to Mixed and log one pack. The two-kilometre route stays fixed. The drone can fly empty, with one pack or with two.</p>
 <div class="actions">${choose("load", ["Empty", "One pack", "Two packs"], c.load)}</div>
 <div role="status"><h3>Prediction · ${s.output} Wh</h3>
 ${bars(s.parts)}
 <p>−8 Wh ← zero at centre → +8 Wh</p>
 ${summary(String(c.bg) + c.load)}
 <p>Change from original prediction · ${sign(s.output - 22)} Wh</p></div>
 <p>Each bar shows a signed contribution on the same scale. The browser multiplies each deviation from the selected mean by its model weight. Changing the background can change the ranking without changing the prediction.</p>
 ${orders(bg, c.load)}
 ${btn("logAttr", "Log comparison", "primary")}<p role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <h3>Comparison log</h3>${c.experiments.map(summary).join("")}</section>
 <section><div class="tag">GLOBAL / FOUR ORIGINAL FLIGHTS</div><h2>Which clue matters across flights?</h2>
 <p>These are the original audit flights, separate from the reference population. The pack switch above only edits the what-if flight. The background switch updates both views.</p>
 <table><caption>${names[c.bg]} background · signed Wh</caption><thead><tr><th>Trip</th><th>Route</th><th>Cargo</th><th>Output</th></tr></thead><tbody>${flights
   .map((row, i) => {
     const r = explain(row, bg);
     return `<tr><th>${"ABCD"[i]}</th><td>${sign(r.parts[0])}</td><td>${sign(r.parts[1])}</td><td>${r.output}</td></tr>`;
   })
   .join("")}</tbody></table>
 <details><summary>Inspect flight inputs</summary>${code(flightInputs())}</details>
 <p>Take the absolute value of each entry in one contribution column. Add those sizes and divide by four. This measures average magnitude across this small audit group.</p>
 ${note("fleet", "Mean distance magnitude under Mixed (Wh)")}${btn("meanAttr", "Check mean")}<p id="reconcile" role="status">${feedback.startsWith("✓ Distance") || feedback.startsWith("Drop") ? feedback : ""}</p>
 <details><summary>Compare global means for ${names[c.bg]}</summary><p>Distance · ${importance[0]} Wh<br>Cargo · ${importance[1]} Wh</p><p>A larger mean describes this group and background. It need not identify the largest term on flight A.</p></details>
 </section>
 <section><h2>What can the explanation support?</h2>
 <p>In Mixed, longer routes tend to carry more packs. Such correlation means the inputs move together. Independent SHAP can pair routes with loads rarely seen together. A method that accounts for their dependence may share credit differently. Two full-load examples also make a fragile reference.</p>
 <p>This estimator ignores wind and temperature. Recomputing a prediction cannot establish what caused actual battery use. Compare repeated matched flights with controlled loads and measured energy before making a physical claim.</p>
 <details><summary>How Python produced the controls</summary>
 ${code("import shap\nmask = shap.maskers.Independent(background)\nexplain = shap.LinearExplainer(model, mask)\nresult = explain(flights)\nprint(result.values)")}
 <p>Import the SHAP library. The dots select a tool that supplies missing features from the reference table. LinearExplainer takes the fixed model (weights and constant) and that tool. Calling it on a table with one flight per row returns an explanation object. Its values attribute holds two signed contributions per flight. Its base_values hold the starting estimates.</p>
 <p>Recorded with SHAP ${data.version}. Browser arithmetic uses the equivalent independent linear formula. More complex models can require different calculations.</p></details>
 ${note("explanation", "Compare the local and global rankings. What changed with the background? What can removing a pack tell you, and what would you measure next?")}
 ${c.mode === 3 ? "Practice only" : btn("attrFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="attrStatus" role="status">${feedback.startsWith("Logged") || feedback.startsWith("✓ Distance") || feedback.startsWith("Drop") ? "" : feedback}</p>${link("Repair", "Review repair")}</section>`;
}
function flightInputs() {
  return flights
    .map(
      ([km, p], i) =>
        "ABCD"[i] + " · " + km + " km · " + p + " pack" + (p === 1 ? "" : "s"),
    )
    .join("\n");
}
export function page(c, ui) {
  switch (c.page) {
    case "Desk":
      return `<article class="hero polar"><div class="tag">CASE 013 &nbsp; / &nbsp; POLAR AIRLIFT</div><h1>Inside the Black Box</h1><p>A research drone predicts 22 Wh for a sample pickup. Its explanation adds up to 26 Wh. The crew blames distance. Does the evidence agree?</p><div class="actions">${ui.next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Flight A · Antarctic coast</h2><p>Check where each watt-hour came from. Compare one flight with the fleet, then change the cargo without changing the route.</p><p>Synthetic flights · local calculations checked against recorded Python SHAP values.</p>${ui.link("Evidence", "Inspect the estimate")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger": {
      const h = steps(c);
      return `<section><h2>Trace the explanation</h2><p>Local browser replay. Select a line to pause after it runs. The highlight marks the last instruction.</p>
 ${playback(c, ui, h, c.step >= 3 && h[4].output !== 22 ? '<p class="bad">First divergence at line 4 · check the direction of each term.</p>' : "")}
 ${ui.note("diagnosis", "Why does this calculation change the total without changing the prediction?")}${ui.next("Repair", "Repair the panel")}</section>`;
    }
    case "Repair":
      return workshop(c, ui);
    case "Model":
      return lab(c, ui);
  }
}

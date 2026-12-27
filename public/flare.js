import data from "./flare.json" with { type: "json" };
import { playback } from "./playback.js";
const { fit, validation, test } = data.panels;
for (const rows of [fit, validation, test]) {
  rows.forEach(Object.freeze);
  Object.freeze(rows);
}
const original = "loss = error",
  reference = "loss = error ** 2";
const fmt = (x) => String(+x.toFixed(5));
const pct = (x) => fmt(x * 100) + "%";
const index = (p) => Math.min(3, Math.floor(p * 4));
const ranges = ["0–<25%", "25–<50%", "50–<75%", "75–100%"];
export function parse(body) {
  const m =
    /^[ \t]*loss[ \t]*=[ \t]*error(?:[ \t]*(\*\*[ \t]*2|\*[ \t]*error))?[ \t]*$/.exec(
      body,
    );
  if (!m)
    throw Error(
      "Assign loss from error. Try multiplication or a power of two. Use one Python line.",
    );
  return m[1] ? (x) => x * x : (x) => x;
}
export function summary(rows, fn = parse(reference)) {
  if (!Array.isArray(rows) || !rows.length)
    throw Error("At least one forecast is needed.");
  const bins = ranges.map((range) => ({ range, n: 0, total: 0, hits: 0 }));
  const losses = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2)
      throw Error("Each window needs a forecast and an outcome.");
    const [p, y] = row;
    if (!Number.isFinite(p) || p < 0 || p > 1)
      throw Error("Probability must be between 0 and 1 inclusive.");
    if (y !== 0 && y !== 1) throw Error("Outcome must be 0 or 1.");
    const b = bins[index(p)];
    b.n++;
    b.total += p;
    b.hits += y;
    losses.push(fn(p - y));
  }
  return {
    bins: bins.map((b) => ({
      ...b,
      mean: b.n ? b.total / b.n : null,
      rate: b.n ? b.hits / b.n : null,
    })),
    losses,
    average: losses.reduce((a, b) => a + b, 0) / rows.length,
  };
}
export function calibrate(rows, training = fit) {
  const { bins } = summary(training);
  summary(rows);
  return rows.map(([p, y]) => [bins[index(p)].rate ?? p, y]);
}
function verify(body) {
  const fn = parse(body);
  return [
    validation,
    calibrate(validation),
    [
      [0, 1],
      [1, 1],
      [0.25, 0],
    ],
  ].every((rows) =>
    summary(rows, fn).losses.every(
      (x, i) => Math.abs(x - (rows[i][0] - rows[i][1]) ** 2) < 1e-10,
    ),
  );
}
function passed(c) {
  const last = c.tests.at(-1);
  return last?.body === c.body && last.ok && verify(c.body);
}
const checks = [
  ...summary(validation)
    .bins.slice(2)
    .map((b) => b.rate * 100),
  Number(fmt(summary([validation[1], validation[10]]).average)),
];
const math = (c) =>
  checks.every((v, i) => Number(c.notes[["low", "high", "pair"][i]]) === v);
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!math(c) || !c.notes.prediction?.trim())
    return "Complete the three calculations and predict the old score in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to print and explain the error.";
  if (!passed(c)) return "Test your repaired scoring line.";
  if (!["Raw", "Calibrated"].every((x) => c.experiments.includes(x)))
    return "Log both validation runs.";
  if (!c.notes.forecast?.trim())
    return "Predict whether the adjustment will help on new windows.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  math(c) ? 4 : 0,
  c.released && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.adjusted = false;
  c.released = false;
}
export function restore(c) {
  if (
    typeof c.adjusted !== "boolean" ||
    typeof c.released !== "boolean" ||
    c.notes.edit !== c.body ||
    !c.experiments.every((x) => ["Raw", "Calibrated"].includes(x)) ||
    c.step >= steps(c).length ||
    (c.released && (c.mode === 3 || !passed(c)))
  )
    throw Error("Invalid forecast attempt.");
  c.done =
    c.done && c.released && !remaining(c) && !!c.notes.explanation?.trim();
}
export function action(c, a) {
  if (a === "flareMath")
    return math(c)
      ? "✓ Both frequencies and the two-window score agree."
      : "Count flares per ten windows. For the pair, square each difference before averaging.";
  if (a === "probeFlare") {
    try {
      const value = c.notes.probe?.trim();
      if (!value || !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(value))
        return "Enter a decimal number.";
      return (
        "For a flare, squared error = " +
        fmt(summary([[Number(value), 1]]).average)
      );
    } catch (e) {
      return e.message;
    }
  }
  if (a === "flareTests") {
    let ok = false;
    try {
      ok = verify(c.body);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "rawFlare" || a === "adjustFlare") {
    c.adjusted = a === "adjustFlare";
    return "";
  }
  if (a === "logFlare") {
    const label = c.adjusted ? "Calibrated" : "Raw";
    if (!c.experiments.includes(label)) c.experiments.push(label);
    return "Logged " + label;
  }
  if (a === "releaseFlare") {
    const reason = remaining(c);
    if (reason) return reason;
    c.released = true;
    return "";
  }
  if (a === "flareFinish") {
    const reason = remaining(c);
    if (reason) return reason;
    if (!c.released || !c.notes.explanation?.trim())
      return "Review the final comparison and record your explanation.";
    c.done = true;
    return "✓ Case saved. Written reasoning awaits review.";
  }
}
export function steps(c) {
  const body =
    c.trace === "proposal"
      ? c.body
      : c.trace === "fixed"
        ? reference
        : original;
  const [p, y] = validation[10],
    error = p - y,
    loss = parse(body)(error);
  return [
    ["p = " + p, "p · float · estimated flare chance " + pct(p)],
    ["y = " + y, "y · integer · no flare"],
    ["error = p - y", "error · float · " + fmt(error)],
    [body, "loss · float · " + fmt(loss)],
    ["print(loss)", "Output · " + String(loss)],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 4 ? loss : null,
  }));
}
function plot(rows) {
  const { bins } = summary(rows);
  return `<svg viewBox="0 0 310 280" role="img" aria-label="Reliability diagram. Point coordinates and counts follow in the table." style="max-width:410px;display:block;width:100%;margin:auto">
 <g stroke="#526372" fill="none"><path d="M56 18V238H276M56 128H276M166 18V238"/><path d="M56 238L276 18" stroke="#f3b452" stroke-width="2" stroke-dasharray="6 5"/></g>
 <g fill="#e1ecf5" font-size="12" text-anchor="middle"><text x="54" y="255">0</text><text x="166" y="255">50%</text><text x="275" y="255">100%</text><text x="166" y="274">Mean forecast</text><text x="38" y="242">0</text><text x="37" y="132">50%</text><text x="37" y="22">100%</text><text transform="translate(12 128) rotate(-90)">Observed flares</text></g>
 ${bins
   .filter((b) => b.n)
   .map(
     (b) =>
       `<circle cx="${56 + 220 * b.mean}" cy="${238 - 220 * b.rate}" fill="#64efff" stroke="#101728" stroke-width="2" r="6"/>`,
   )
   .join("")}</svg>
 <table><caption>Window counts and reliability</caption><thead><tr><th>Bin</th><th>Count</th><th>Mean</th><th>Flares</th></tr></thead><tbody>${bins.map((b) => `<tr><th>${b.range}</th><td>${b.n}</td><td>${b.n ? pct(b.mean) : "—"}</td><td>${b.n ? pct(b.rate) : "—"}</td></tr>`).join("")}</tbody></table>
 <p>Browser calculation. Each dot groups forecasts in a 25-point interval, including the lower edge and excluding the upper edge except 100%. Across is the sum of probabilities divided by count. Up is flares divided by count. Empty bins have no dot or rate.</p>
 <p>The dashed diagonal means agreement. Above it the event chance is understated. Below it the chance is overstated. These forecasts all favor a flare, so those correspond to underconfidence and overconfidence. A small group can agree by chance.</p>`;
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / PROBABILITY</div><h2>Think in groups of windows</h2><p>A window is one observation period. A 75% flare forecast means we expect about three flares per four similar windows, counting at most one per window. It cannot say which three. Divide a percentage by 100 to get a probability from 0 to 1.</p>
 ${code("chances = [0.7, 0.8]\nmean = sum(chances) / len(chances)\nprint(mean)")}
 <p>Line 1 assigns a list of decimal numbers (floats) to chances. Brackets hold the list and the comma separates entries. Line 2 calls sum to add them and len to count them. Divide with / to share the total equally. Line 3 displays 0.75. Without division we would report 1.5, an impossible probability.</p>
 <h3>Check reliability</h3>${code("observed = [1, 0]\nrate = sum(observed) / len(observed)\nprint(rate)")}
 <p>Save one whole number per window. A 1 marks a flare, a 0 marks none. Adding counts events. Dividing by two gives the fraction with flares. Printing shows 0.5. Multiply by 100 to read 50%.</p>
 ${code("Forecast  ■■■□  75%\nObserved  ■■□□  50%")}
 <p>Each block represents 25 percentage points. The forecast exceeds the observed fraction here. Calibration asks whether probabilities agree with frequencies over many comparable cases.</p></section>
 <section><h2>Keep opposite misses from cancelling</h2><p>Suppose a 0.5 forecast meets a flare. Subtract the outcome to get −0.5. A second 0.5 forecast meets no flare, giving +0.5. Their ordinary average is zero despite both missing.</p>
 ${code("error = 0.5 - 1\nsquared = error ** 2\nprint(squared)")}
 <p>The first line stores a signed difference. The second uses ** to raise it to a power. A power of 2 multiplies the number by itself (using * 2 would double it instead), so −0.5 × −0.5 becomes 0.25. The last line displays that result. The other miss also contributes 0.25.</p>
 <p>Binary Brier score = sum of squared differences ÷ number of windows. Here (0.25 + 0.25) ÷ 2 = 0.25. Zero is perfect and one is worst. Lower is better on the same observations. It measures overall probability error, so inspect reliability too.</p>
 ${code("losses = [0.25, 0.25]\nscore = sum(losses) / len(losses)\nprint(score)")}
 <p>Collect one penalty per forecast. Average the penalties before printing so longer logs do not automatically score worse. Reject empty logs before dividing.</p>${next("Evidence", "Inspect the forecast log")}</section>`;
}
function evidence(c, { note, code, btn, next, link, feedback }) {
  return `<section><h2>Twenty validation windows</h2><p>The solar observatory issued two estimates. Read left to right. Each digit records one window, with 1 for a flare and 0 for none. These synthetic outcomes are fixed.</p>
 ${code(
   [0, 10]
     .map(
       (i) =>
         pct(validation[i][0]) +
         " → " +
         validation
           .slice(i, i + 10)
           .map((r) => r[1])
           .join(" "),
     )
     .join("\n"),
 )}
 ${c.mode === 0 ? "<p>Count the ones in each row. Each of ten windows contributes ten percentage points.</p>" : ""}
 ${note("low", "Observed flare percentage for 60% forecasts (number)")}${note("high", "Observed flare percentage for 90% forecasts (number)")}
 <p>Take window 2 (0.6, flare) and window 11 (0.9, no flare). Subtract each outcome, square each difference and average the two penalties.</p>
 ${note("pair", "Two-window Brier score as a decimal")}${btn("flareMath", "Check calculations")}<p id="reconcile" role="status">${feedback.startsWith("✓") || feedback.startsWith("Count") ? feedback : ""}</p>
 <details><summary>Inspect the reliability diagram</summary>${plot(validation)}</details></section>
 <section><h2>Validate a probability</h2><p>Try 0.75 and then 75. This separate browser check assumes a flare occurred.</p>${note("probe", "Probability from 0 to 1")}${btn("probeFlare", "Check input")}<p id="flareStatus" role="status">${feedback.startsWith("✓") || feedback.startsWith("Count") ? "" : feedback}</p></section>
 <section><h2>Inspect the old evaluator</h2>
 ${code(
   steps({ trace: "broken" })
     .map((t) => t.src)
     .join("\n"),
 )}
 <p>p holds a probability and y holds the observed outcome. The minus sign subtracts y from p. Assigning error directly to loss keeps its sign. print shows that contribution. The evaluator repeats these lines for each window and averages the printed losses.</p>
 ${note("prediction", "What prints for window 11? How could the average be zero?")}${link("Start", "Review probabilities and scores")}${next("Debugger", "Trace window 11")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const score = summary(validation, parse(c.body));
    return `<h3>${passed(c) ? "✓ Scoring checks passed" : "Review the scoring line"}</h3>
 <p>Twenty-window average · old 0 → edit ${fmt(score.average)}. Window 2 contributes ${fmt(score.losses[1])} and window 11 contributes ${fmt(score.losses[10])}.</p>
 <p>${passed(c) ? "Individual losses match the squared differences for raw and calibrated windows plus boundary cases." : "A negative penalty can erase another miss. Compare each contribution with its square."}</p>`;
  } catch (e) {
    return e.message;
  }
}
function finalLedger() {
  const raw = summary(test).losses;
  const adjusted = summary(calibrate(test)).losses;
  return (
    "p     y     raw   adjusted\n" +
    test
      .map(([p, y], i) =>
        [p, y, raw[i], adjusted[i]].map((x) => fmt(x).padEnd(6)).join(""),
      )
      .join("\n")
  );
}
function model(c, { note, btn, feedback, link, code }) {
  const rows = c.adjusted ? calibrate(validation) : validation;
  const score = (rows) => fmt(summary(rows).average);
  const fitBins = summary(fit).bins.filter((b) => b.n);
  return `<section><div class="tag">CALIBRATION / FIXED FORECAST SOURCE</div><h2>Learn a correction on earlier windows</h2>
 <p>Group a separate set of twenty earlier forecasts. Replace each new probability with its group’s earlier flare fraction. Keep the original estimate for a group with no history. The source model stays frozen.</p>
 ${code(fitBins.map((b) => pct(b.mean) + " → " + b.hits + " / " + b.n + " → " + pct(b.rate)).join("\n"))}
 <details><summary>Earlier outcomes and Python lookup</summary>
 ${code(
   [0, 10]
     .map(
       (i) =>
         pct(fit[i][0]) +
         " → " +
         fit
           .slice(i, i + 10)
           .map((r) => r[1])
           .join(" "),
     )
     .join("\n"),
 )}
 ${code("rates = [None, None, 0.7, 0.8]\np = 0.9\nslot = min(int(p * 4), 3)\nadjusted = rates[slot]\nif adjusted is None:\n    adjusted = p")}
 <p>Store the four earlier fractions in order. None marks a missing rate. Set p to the incoming forecast. Multiplying by four and dropping the fractional part with int gives the bin index, starting at zero. min caps it at 3 so 1.0 stays in the last bin. Brackets read the indexed rate. The colon starts a condition’s block. Only a missing rate runs the indented fallback. Validate p before indexing.</p></details>
 <h3>Compare the same twenty validation windows</h3><div class="actions">${btn("rawFlare", "Raw", !c.adjusted ? "selected" : "", 'aria-pressed="' + !c.adjusted + '"')}${btn("adjustFlare", "Calibrated", c.adjusted ? "selected" : "", 'aria-pressed="' + c.adjusted + '"')}</div>
 <p role="status">Reference Brier · ${score(rows)} · ${c.adjusted ? "calibrated" : "raw"}</p>${plot(rows)}
 ${btn("logFlare", "Log validation run", "primary")}<p role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 ${c.experiments.map((x) => "<p>" + x + " · " + score(x === "Raw" ? validation : calibrate(validation)) + "</p>").join("")}</section>
 <section><h2>Check on later windows</h2>
 ${
   c.mode === 3
     ? "Practice only. Final evaluation stays sealed."
     : c.released
       ? `<p>Recorded prediction</p>${code(c.notes.forecast)}
 <h3>Final Brier · ${score(test)} raw → ${score(calibrate(test))} calibrated</h3>
 <p>Twenty later windows, scored with the same fixed correction. It increased the error here. A small calibration sample can give an unreliable estimate. Keep this panel out of further tuning.</p>
 <details><summary>Verify final counts</summary>${plot(test)}
 <p>Check each penalty below. For each column of penalties, add the twenty values and divide by twenty.</p>
 ${code(finalLedger())}</details>
 ${note("explanation", "Why did validation and final results differ? What evidence would you collect before adopting the correction?")}
 ${btn("flareFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}`
       : `<p>Log both runs and verify the repair first. Opening the final comparison locks your scoring line and prediction for this attempt.</p>${note("forecast", "Will calibration help on new windows? Explain your prediction.")}${btn("releaseFlare", "Open final comparison", "primary")}`
 }
 <p id="flareStatus" role="status">${feedback.startsWith("Logged") ? "" : feedback}</p>${link("Repair", "Review repair")}</section>`;
}
export function page(c, ui) {
  const { btn, code, note, next } = ui;
  switch (c.page) {
    case "Desk":
      return `<article class="hero sun"><div class="tag">CASE 010 &nbsp; / &nbsp; SOLAR WATCH</div><h1>The Confident Liar</h1><p>The observatory reports zero forecast error. Yet a 90% flare warning just met a quiet Sun. Can the team trust its score?</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Mission brief</h2><p>A single quiet window is possible even at 90%. Check groups of forecasts, trace the scoring code and test a correction on separate windows.</p><p>Fictional observations · browser calculations checked against Python.</p>${ui.link("Evidence", "Read the log")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger": {
      const h = steps(c);
      return `<section><h2>Trace window 11</h2><p>Local browser replay. The highlighted line has run. Select a line to pause after it.</p>
 ${playback(c, ui, h, c.step >= 3 && h[4].output !== 0.81 ? '<p class="bad">First divergence at line 4 · compare this penalty with the square of the error.</p>' : "")}
 ${note("diagnosis", "Why do the two groups hide each other’s errors?")}${next("Repair", "Repair the loss")}</section>`;
    }
    case "Repair":
      return `<section><h2>Repair line 4</h2><p>Use one assignment to loss. The local interpreter accepts error alone, multiplication by error, or a power of two.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${c.released ? code(c.body) : note("edit", "Your Python assignment")}</section></div>
 <div class="actions">${c.released ? "Locked after final evaluation" : btn("flareTests", "Test scoring line", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "What happens when one miss is negative?",
   "Each penalty should be nonnegative.",
   "Multiply the difference by itself.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(reference) : ""}
 <div id="flareResults" role="status">${results(c)}</div>${next("Model", "Compare calibration")}</section>`;
    case "Model":
      return model(c, ui);
  }
}

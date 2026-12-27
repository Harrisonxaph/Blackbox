import data from "./minority.json" with { type: "json" };
const { actual, cases, controls } = data;
Object.freeze(actual);
for (const run of cases) Object.freeze(run.predicted);
const original = "total = tp + fp",
  reference = "total = tp + fn";
const metrics = ["accuracy", "precision", "recall", "f1"];
const pct = (v) => (v === null ? "Undefined" : +(v * 100).toFixed(1) + "%");
const python = (v) =>
  v === null ? "None" : Number.isInteger(v) ? v.toFixed(1) : String(v);
export function measure(a, p) {
  if (
    !Array.isArray(a) ||
    !Array.isArray(p) ||
    !a.length ||
    a.length !== p.length
  )
    throw Error("Use two equal, nonempty lists.");
  if ([...a, ...p].some((x) => x !== 0 && x !== 1))
    throw Error("Use only binary labels.");
  let tp = 0,
    fp = 0,
    fn = 0,
    tn = 0;
  a.forEach((v, i) => {
    if (v) {
      if (p[i]) tp++;
      else fn++;
    } else if (p[i]) fp++;
    else tn++;
  });
  const ratio = (n, d) => (d ? n / d : null);
  return {
    tp,
    fp,
    fn,
    tn,
    accuracy: (tp + tn) / a.length,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
  };
}
export function parse(body) {
  const match = /^ *total *= *(tp|fp|fn|[0-9]) *\+ *(tp|fp|fn|[0-9]) *$/.exec(
    body,
  );
  if (!match)
    throw Error(
      "Assign total with = and add two counts using +. Use tp, fp, fn or single digits.",
    );
  return (counts) =>
    match.slice(1).reduce((sum, k) => sum + (counts[k] ?? Number(k)), 0);
}
export function evaluate(body, counts) {
  const total = parse(body)(counts);
  return { total, value: total === 0 ? null : counts.tp / total };
}
export function verify(body) {
  return [
    ...cases.map(({ metrics: m }) => ({ ...m, expected: m.recall })),
    ...controls,
  ].map((t) => {
    const { total, value } = evaluate(body, t);
    return { ...t, value, ok: total === t.tp + t.fn && value === t.expected };
  });
}
function passed(c) {
  try {
    return c.tests.at(-1)?.body === c.body && verify(c.body).every((t) => t.ok);
  } catch {
    return false;
  }
}
const written = (c) =>
  ["prediction", "diagnosis", "explanation"].every((k) => c.notes[k]?.trim());
const answers = [
  ["quietAccuracy", 90],
  ["quietRecall", 0],
  ["precision", 100],
  ["recall", 50],
  ["f1", 66.7],
];
const mistake = (c) =>
  answers.find(
    ([k, v]) =>
      !/^\d+(\.\d+)?$/.test(c.notes[k]?.trim()) ||
      Math.abs(Number(c.notes[k]) - v) > 0.05,
  );
const choice = (c) =>
  c.notes.metric?.trim().toLowerCase() === "recall" &&
  c.notes.detector?.trim().toLowerCase() === "sweep";
const compared = (c) => ["0", "1", "2"].every((k) => c.experiments.includes(k));
export const levels = (c) => [
  passed(c) ? 4 : 0,
  mistake(c) ? 0 : 4,
  choice(c) && compared(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (mistake(c)) return "Check the five percentages in Evidence Laboratory.";
  if (!c.traced)
    return "Step through the original Scout function until it returns.";
  if (!passed(c)) return "Pass the repair tests with your current instruction.";
  if (!compared(c))
    return "Inspect Quiet, Scout and Sweep on the same recordings.";
  if (!choice(c))
    return "Which metric counts the share of real rescues found? Choose the detector that maximises it within five alerts.";
  if (!written(c))
    return "Save your prediction in Evidence, diagnosis in Debugger and recommendation here.";
  return "";
}
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.sample = 1;
}
export function restore(c) {
  if (
    (c.mix !== undefined && !["2", "8", "18", "98"].includes(c.mix)) ||
    ![0, 1, 2].includes(c.sample) ||
    c.notes.edit !== c.body ||
    c.experiments.some((k) => !["0", "1", "2"].includes(k)) ||
    c.step >= steps(c).length
  )
    throw Error("Invalid rescue attempt.");
  c.done = c.done && !remaining(c);
}
const selected = (c) =>
  c.trace === "broken" ? original : c.trace === "fixed" ? reference : c.body;
function source(body, { tp, fp, fn }) {
  return [
    "def recall(tp, fp, fn):",
    "    " + body,
    "    if total == 0:",
    "        return None",
    "    return tp / total",
    "result = recall(" + [tp, fp, fn].join(", ") + ")",
    "print(result)",
  ];
}
export function steps(c) {
  const m = cases[c.sample].metrics;
  const { total, value } = evaluate(selected(c), m);
  const inputs = "tp = " + m.tp + ", fp = " + m.fp + ", fn = " + m.fn;
  return [
    {
      line: 1,
      info: "Define recall. Python saves the function and skips its body.",
    },
    {
      line: 6,
      info: "Call recall. Bind arguments in order. Assignment waits for the return.",
      local: inputs,
    },
    {
      line: 2,
      info: "Add the selected counts. Store " + total + " in total.",
      local: inputs,
      total,
      diverged: total !== m.tp + m.fn,
    },
    {
      line: 3,
      info:
        "total == 0 is " +
        (total === 0 ? "True. Enter the guard." : "False. Skip the guard."),
      local: inputs,
      total,
    },
    {
      line: total === 0 ? 4 : 5,
      info:
        total === 0
          ? "Return None because division by zero is undefined."
          : "Divide " + m.tp + " by " + total + " and return the float.",
      local: inputs,
      total,
      returned: python(value),
    },
    {
      line: 6,
      info: "The function ends. Its local names disappear. Store the returned value in result.",
      result: python(value),
    },
    {
      line: 7,
      info: "Print the value held by result.",
      result: python(value),
      output: python(value),
    },
  ];
}
export function action(c, a) {
  if (/^clear(2|8|18|98)$/.test(a)) {
    c.mix = a.slice(5);
    return "";
  }
  if (a === "rescueMath") {
    const wrong = mistake(c);
    if (!wrong) return "✓ All five percentages agree.";
    return {
      quietAccuracy: "How many of the 20 sectors are clear?",
      quietRecall: "How many people did Quiet find out of two?",
      precision: "Divide correct alerts by every Scout alert.",
      recall: "Divide people found by all people present.",
      f1: "Double the hits. Divide by twice the hits plus false alarms and misses. Multiply by 100.",
    }[wrong[0]];
  }
  if (/^call[012]$/.test(a)) {
    c.sample = Number(a.at(-1));
    c.step = 0;
    return "";
  }
  if (a === "rescueTests") {
    let ok = false;
    try {
      ok = verify(c.body).every((t) => t.ok);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (/^trial[012]$/.test(a)) {
    c.experiments.push(a.at(-1));
    return "";
  }
  if (a === "rescueFinish") {
    const reason = remaining(c);
    c.done = !reason;
    return reason || "✓ Case saved. Written reasoning awaits review.";
  }
}
function sectorGrid(run) {
  const labels = ["TN", "FP", "FN", "TP"];
  return `<div class="sectors">${actual.map((x, i) => `<span class="outcome${2 * x + run.predicted[i]}">${i + 1}<b>${labels[2 * x + run.predicted[i]]}</b></span>`).join("")}</div>
 <p>Each tile shows a sector number and its outcome. Read left to right. The browser compares frozen synthetic observations and guesses. TP means found, FN missed, FP false alert and TN correctly clear.</p>`;
}
export function buildMix(clear) {
  if (![2, 8, 18, 98].includes(clear))
    throw Error("Choose one of the four sample sizes.");
  const labels = [1, 1, ...Array(clear).fill(0)];
  return measure(
    labels,
    labels.map(() => 0),
  );
}
function builder(c, btn) {
  const clear = Number(c.mix ?? 2),
    m = buildMix(clear);
  return `<section><h2>Build your own imbalance</h2><p>Keep two occupied sectors. Predict clear every time. Before adding empty sectors, predict which score will change. This browser experiment is separate from the mission.</p>
 <div class="actions">${[2, 8, 18, 98].map((n) => btn("clear" + n, n + " clear", clear === n ? "selected" : "", 'aria-pressed="' + (clear === n) + '"')).join("")}</div>
 <div role="status"><p>Accuracy · ${clear} correct ÷ ${clear + 2} sectors = ${pct(m.accuracy)}<br>Recall · 0 found ÷ 2 climbers = ${pct(m.recall)}</p>
 <div class="mix" style="--empty:${pct(m.accuracy)}"></div></div>
 <p>The striped end shows the occupied share of all sectors. The solid part shows clear sectors. Extra easy examples raise accuracy without finding anyone.</p></section>`;
}
function lesson(code, next, c, btn) {
  return `<section><div class="tag">01 / FUNCTION CALLS</div><h2>Give a calculation a name</h2>
 <p>Imagine counting goals across two halves. Define the job once and supply new numbers each time.</p>
 ${code("def goals(first, second):\n    return first + second\nscore = goals(2, 1)\nprint(score)")}
 <ol><li>def defines a function called goals. Inside parentheses, first and second are parameters, temporary names separated by a comma. The colon starts the body.</li><li>Four spaces put this line inside the function. It waits until a call. + adds the values. return sends the answer back and stops the function. Without it, the call gives None, meaning no value here.</li><li>Python evaluates the right side first. The arguments 2 and 1 fill first and second in order. The call returns 3. The single = stores that integer in score. Change 1 to 4 and you get 6.</li><li>print displays 3. Removing this line leaves the stored result intact. Printing inside the function would not replace return.</li></ol></section>
 <section><div class="tag">02 / UNEVEN GROUPS</div><h2>Which group are we counting?</h2>
 <p>Suppose only one of ten rooms is occupied. Predicting empty every time gets 9 ÷ 10 = 90% accuracy and finds nobody. This uneven split is class imbalance. The smaller group is the minority.</p></section>${builder(c, btn)}<section><h2>Measure the alerts</h2>
 <p>Now a separate example. Two correct alerts (TP), two false alerts (FP), one missed person (FN) and five correctly clear rooms (TN).</p>
 <div class="sectors example">${["TP", "TP", "FP", "FP", "FN", "TN", "TN", "TN", "TN", "TN"].map((x) => "<span>" + x + "</span>").join("")}</div>
 <p>Each tile is one illustrative room. Count the groups named in each fraction.</p>
 <h3>Precision · Can we trust an alert?</h3><p>Divide correct alerts by all alerts. TP ÷ (TP + FP) = 2 ÷ 4 = 50%.</p>
 <h3>Recall · Did we find the people?</h3><p>Divide people found by all people present. TP ÷ (TP + FN) = 2 ÷ 3 ≈ 66.7%. The wavy equals sign means approximately.</p>
 <h3>F1 · How do the two measures balance?</h3><p>Count each hit twice because it belongs to both groups. Divide by the combined group sizes. 2 × TP ÷ (2 × TP + FP + FN) = 4 ÷ 7 ≈ 57.1%. This harmonic mean penalises a low score on either measure. It ignores true negatives and assigns no special cost to a miss.</p>
 ${code("tp = 2\nfp = 2\nfn = 1\nprecision = tp / (tp + fp)\nrecall = tp / (tp + fn)\nf1 = 2 * tp / (2 * tp + fp + fn)")}
 <p>The first three lines store whole counts. Each later line stores one fraction. Parentheses group the divisor, * multiplies and / divides to give a float. Multiply a share by 100 for a percentage. Keep full precision until displaying it.</p></section>
 <section><div class="tag">03 / EMPTY GROUPS</div><h2>When a fraction has no answer</h2>
 ${code("def share(part, total):\n    if total == 0:\n        return None\n    return part / total")}
 <p>Define two parameters. The if line compares total with zero using ==. Its extra-indented return exits early. The last line divides only if the guard was skipped. Without the guard a zero divisor raises ZeroDivisionError.</p><p>A denominator is the number we divide by. No alerts means undefined precision. No real positives means undefined recall. F1 is undefined if all three counts in its divisor are zero. With misses but no hits, recall and F1 are both zero. Undefined is different from zero.</p>${next("Evidence", "Audit the search")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body);
    return `<h3>${passed(c) ? "✓ Function checks passed" : "Review failed checks"}</h3><p>Browser simulation against recorded Python. Check the divisor as well as the return value. A wrong divisor can still give zero.</p>
 ${tests.map((t) => `<details><summary class="${t.ok ? "good" : "bad"}">${t.ok ? "✓" : "×"} recall(${t.tp}, ${t.fp}, ${t.fn}) · ${pct(t.value)}</summary><p>Expected ${python(t.expected)} · received ${python(t.value)}. Expected divisor ${t.tp + t.fn}, received ${evaluate(c.body, t).total}.</p></details>`).join("")}
 <h3>Scout · same predictions</h3><p>Reported recall ${pct(cases[1].reported)} → edited result ${pct(tests[1].value)}. The detector still finds one person.</p>`;
  } catch (e) {
    return e.message;
  }
}
function report(run) {
  const m = measure(actual, run.predicted);
  return `<h2>${run.name} · ${m.tp + m.fp} alerts</h2><p>${m.tp} found · ${m.fn} missed · ${m.fp} false alerts · ${m.tn} correctly clear</p>
 ${metrics.map((k) => `<div class="scoreline"><span>${k === "f1" ? "F1" : k}</span><div>${m[k] === null ? "—" : '<div class="bar" style="width:' + 100 * m[k] + '%"></div>'}</div><b>${pct(m[k])}</b></div>`).join("")}
 <p>Bars show shares from 0 to 100% using the definitions in Start Here, independently of your edit. A dash means the denominator is zero. These browser calculations describe the same 20 sectors only.</p><details><summary>Inspect the arithmetic</summary>
 <p>Accuracy · (${m.tp} + ${m.tn}) ÷ 20 = ${pct(m.accuracy)}<br>Precision · ${m.tp} ÷ ${m.tp + m.fp} → ${pct(m.precision)}<br>Recall · ${m.tp} ÷ ${m.tp + m.fn} = ${pct(m.recall)}<br>F1 · ${2 * m.tp} ÷ ${2 * m.tp + m.fp + m.fn} = ${pct(m.f1)}</p>
 <p>A zero divisor stops the calculation. Percentages are rounded for display only.</p></details>${sectorGrid(run)}`;
}
export function page(
  c,
  { btn, link, next, code, note, esc, timer, speed, feedback },
) {
  const tag = '<div class="tag">CASE 005 &nbsp; / &nbsp; ALPINE RESCUE</div>';
  switch (c.page) {
    case "Desk":
      return `<article class="hero rescue">${tag}<h1>The Forgotten Minority</h1><p>Quiet reports 90% accuracy. Yet its search drone missed both stranded climbers. A second detector claims perfect recall after finding just one.</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Quiet · search log</h2><p>Only two of twenty sectors contain a climber. Quiet called every sector clear.</p>${sectorGrid(cases[0])}<p>Audit the two claims separately. Which number is correct but misleading? Which calculation is wrong?</p>${link("Evidence", "Compare recordings")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(code, next, c, btn);
    case "Evidence":
      return `<section>${tag}<h2>Find the minority</h2><p>One climber per occupied sector. The rescue team checked each site. A positive means someone is present. The same recordings were scored by both detectors.</p>
 <table><caption>Original synthetic labels · 1 present, 0 clear</caption><thead><tr><th>Sector</th><th>Actual</th><th>Quiet</th><th>Scout</th></tr></thead><tbody>${actual.map((x, i) => `<tr><td>${i + 1}</td><td>${x}</td><td>${cases[0].predicted[i]}</td><td>${cases[1].predicted[i]}</td></tr>`).join("")}</tbody></table>
 <h2>Calculate by hand</h2><p>Enter percentages without the % sign. Round to one decimal where needed.</p>
 ${c.mode === 0 ? "<p>For Quiet, start by counting correct clear sectors. For Scout, mark the hits, false alerts and misses separately before dividing.</p>" : ""}
 <div class="tally">${answers.map(([k], i) => `<label>${["Quiet accuracy", "Quiet recall", "Scout precision", "Scout recall", "Scout F1"][i]}<input data-note="${k}" value="${esc(c.notes[k] || "")}" inputmode="decimal" maxlength="6"></label>`).join("")}</div>
 ${btn("rescueMath", "Check calculations")} <p id="reconcile" role="status">${feedback}</p></section>
 <section><h2>Predict the function output</h2>${code(source(original, cases[1].metrics).join("\n"))}<p>The arguments are true positives, false positives and false negatives in that order. The original code labels this result recall.</p>${note("prediction", "What will Scout print? Which group is being counted?")}${next("Debugger", "Trace the call")}</section>`;
    case "Debugger": {
      const history = steps(c),
        s = history[c.step],
        previous = history[c.step - 1];
      const run = cases[c.sample];
      return `<section>${tag}<h2>Follow a function call</h2><p>Browser simulation · highlighted line just ran. Choose a line to pause after it runs. The call line appears twice because assignment waits for return.</p>
 <div class="actions">${cases.map((r, i) => btn("call" + i, r.name, c.sample === i ? "selected" : "")).join("")}</div>
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference", c.trace === "fixed" ? "selected" : "") : ""}</div>
 <div class="trace">${source(selected(c), run.metrics)
   .map((line, i) =>
     btn(
       "line" + (i + 1),
       (c.points.includes(i + 1) ? "● " : "  ") + (i + 1) + "  " + esc(line),
       s.line === i + 1 ? "current" : "",
       'aria-pressed="' + c.points.includes(i + 1) + '"',
     ),
   )
   .join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", c.step === 6 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", c.step === 6 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${c.step + 1} / 7 · ${s.info}</p>${c.step >= 2 && history[2].diverged ? '<p class="bad">First divergence at line 2. Compare the divisor with the number of real climbers.</p>' : ""}</div>
 ${code("Local integers · " + (s.local ?? "—") + "\ntotal (int) · " + (previous?.total ?? "—") + " → " + (s.total ?? "—") + "\nReturned · " + (s.returned ?? "—") + "\nresult · " + (s.result ?? "—") + "\nPrinted · " + (s.output ?? "—"))}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, j) => btn("jump" + j, j + 1 + " · " + t.info))
   .join("")}</details>
 ${note("diagnosis", "Why is the divisor wrong? Explain how this differs from Quiet’s accuracy problem.")}${next("Repair", "Repair recall")}</section>`;
    }
    case "Repair":
      return `<section>${tag}<h2>Repair the function body</h2><p>Keep the parameters and zero check. Rewrite line 2. Indentation is supplied. This local JavaScript interpreter accepts an assignment to total with two terms joined by +. Use tp, fp, fn or single digits.</p>
 <div class="compare"><section>Original${code(source(original, cases[1].metrics).join("\n"))}</section><section>Proposal<pre id="preview">${esc(source(c.body, cases[1].metrics).join("\n"))}</pre></section></div>
 ${note("edit", "Your line 2")}${btn("rescueTests", "Test function", "primary")} ${btn("inspect", "Trace edit")} ${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${[
   "Ask which people exist even if no alert sounds.",
   "Count both kinds of occupied sector.",
   "Use hits plus misses as the divisor.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join(
     "",
   )}${c.help === 4 ? "<h3>Verified reference</h3>" + code(source(reference, cases[1].metrics).join("\n")) : ""}
 <div id="rescueResults" role="status">${results(c)}</div>${next("Model", "Compare detectors")}</section>`;
    case "Model": {
      const sample = c.experiments.at(-1);
      return `<section>${tag}<h2>Choose a rescue detector</h2><p>Dispatch can investigate up to five alerts. Within that limit, find the largest share of real climbers. Change only the detector on these fixed observations.</p>
 <div class="actions">${cases.map((r, i) => btn("trial" + i, r.name, sample === String(i) ? "selected" : "")).join("")}</div>
 <div role="status">${sample === undefined ? "Select a detector to log its results." : report(cases[sample])}</div>
 <h3>Trial history</h3>${c.experiments
   .map((i) => {
     const r = cases[i],
       m = measure(actual, r.predicted);
     return (
       "<p>" +
       r.name +
       " · " +
       (m.tp + m.fp) +
       " alerts · precision " +
       pct(m.precision) +
       " · recall " +
       pct(m.recall) +
       " · F1 " +
       pct(m.f1) +
       "</p>"
     );
   })
   .join("")}</section>
 <section><h2>Brief dispatch</h2><p>Use the mission objective. F1 weighs precision and recall equally, but a missed rescue and a wasted search have different consequences. Two positive examples leave substantial uncertainty.</p>
 ${note("metric", "Primary metric name")}${note("detector", "Recommended detector name")}${note("explanation", "Defend the decision with counts. What could change with fewer crews or a new mountain?")}
 ${c.mode === 3 ? "Practice only" : btn("rescueFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p role="status" id="rescueStatus">${feedback}</p>${link("Repair", "Review function")}</section>`;
    }
  }
}
export const preview = (body) => source(body, cases[1].metrics).join("\n");

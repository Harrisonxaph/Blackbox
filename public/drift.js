import data from "./drift.json" with { type: "json" };
import { playback } from "./playback.js";
const { rows } = data;
for (const panel of rows) {
  panel.forEach(Object.freeze);
  Object.freeze(panel);
}
Object.freeze(rows);
const original = "accuracy = correct / total if total else None";
const reference = "accuracy = correct / known if known else None";
const labels = [
  "Historical",
  "Input only",
  "Relationship only",
  "Both changes",
];
const pct = (x) => (x === null ? "Pending" : Math.round(100 * x) + "%");
export function inspect(panel) {
  if (!Array.isArray(panel) || !panel.length)
    throw Error("Supply at least one observation.");
  let known = 0,
    rough = 0,
    correct = 0,
    hits = 0;
  for (const pair of panel) {
    if (!Array.isArray(pair) || pair.length !== 2)
      throw Error("Pair each reading with a label or None.");
    const [wave, y] = pair;
    if (![0, 1].includes(wave) || ![0, 1, null].includes(y))
      throw Error(
        "Use binary inputs and labels. Only the label can be pending.",
      );
    rough += wave;
    if (y === null) continue;
    known++;
    correct += Number(wave === y);
    hits += wave * y;
  }
  const total = panel.length;
  return {
    total,
    known,
    rough,
    hits,
    correct,
    accuracy: known ? correct / known : null,
    broken: correct / total,
  };
}
const stats = rows.map(inspect);
export function parse(body) {
  const m =
    /^[ \t]*accuracy[ \t]*=[ \t]*correct[ \t]*\/[ \t]*(known|total)[ \t]+if[ \t]+(known|total)[ \t]+else[ \t]+None[ \t]*$/.exec(
      body,
    );
  if (!m)
    throw Error(
      "Keep the conditional assignment on one line. Choose known or total for the divisor and the guard. Capitalise None.",
    );
  return (s) => {
    if (!s[m[2]]) return null;
    if (!s[m[1]])
      throw Error(
        "ZeroDivisionError · try a week with no labels. Which count must be nonzero before dividing?",
      );
    return s.correct / s[m[1]];
  };
}
function verify(body) {
  const run = parse(body);
  const checks = [
    stats[0],
    stats[4],
    stats[5],
    inspect([
      [1, null],
      [1, 1],
      [0, 0],
    ]),
    inspect([
      [1, 0],
      [0, null],
    ]),
  ];
  return checks.map((s) => run(s) === s.accuracy);
}
function passed(c) {
  const last = c.tests.at(-1);
  return last?.body === c.body && last.ok && verify(c.body).every(Boolean);
}
export function alertFor(s, limit) {
  if (![5, 15, 45].includes(limit)) throw Error("Invalid trigger");
  if (s.known < s.total) return "Wait for labels";
  const drop = Math.round(100 * (stats[0].accuracy - s.accuracy));
  return drop >= limit ? "Investigate" : "Watch";
}
const math = (c) =>
  [25, 75, 70].every(
    (v, i) => Number(c.notes[["before", "after", "partial"][i]]) === v,
  );
const compared = (c) => labels.every((x) => c.experiments.includes(x));
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!math(c) || !c.notes.prediction?.trim())
    return "Check the three percentages and record your hypothesis in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original through print and explain the fault.";
  if (!passed(c)) return "Verify the current repair.";
  if (!compared(c)) return "Log all four controlled scenarios.";
  if (!c.arrived) return "Bring in the delayed inspections.";
  if (!c.triggers.includes(c.limit))
    return "Choose a monitoring trigger and review its effects.";
  if (!c.notes.explanation?.trim() || !c.notes.follow?.trim())
    return "Explain the two 85% results, the alert trade-off and a follow-up check.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  math(c) ? 4 : 0,
  compared(c) && c.arrived && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.scenario = 0;
  c.arrived = false;
  c.limit = 15;
  c.triggers = [];
}
export function restore(c) {
  if (
    ![0, 1, 2, 3].includes(c.scenario) ||
    ![5, 15, 45].includes(c.limit) ||
    !Array.isArray(c.triggers) ||
    !c.triggers.every((x) => [5, 15, 45].includes(x)) ||
    typeof c.arrived !== "boolean" ||
    !c.experiments.every((x) => labels.includes(x)) ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length
  )
    throw Error("Invalid coastal investigation.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "driftMath")
    return math(c)
      ? "✓ Both rough-water shares and the provisional score agree."
      : "Count rough readings out of all twenty. For accuracy count matches out of inspected readings only.";
  if (a === "driftTests") {
    let ok = false;
    try {
      ok = verify(c.body).every(Boolean);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "changeMix" || a === "changeLink") {
    c.scenario ^= a === "changeMix" ? 1 : 2;
    return "";
  }
  if (a === "logDrift") {
    const name = labels[c.scenario];
    if (!c.experiments.includes(name)) c.experiments.push(name);
    return "Logged " + name;
  }
  if (a === "arrival") {
    c.arrived = !c.arrived;
    c.done = false;
    return "";
  }
  if (/^trigger(5|15|45)$/.test(a)) {
    c.limit = Number(a.slice(7));
    if (!c.triggers.includes(c.limit)) c.triggers.push(c.limit);
    c.done = false;
    return "";
  }
  if (a === "driftFinish") {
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
  const s = stats[4],
    result = parse(body)(s);
  return [
    ["total = " + s.total, "total · integer · all sensor readings"],
    ["known = " + s.known, "known · integer · inspections received"],
    [
      "correct = " + s.correct,
      "correct · integer · matches among inspected readings",
    ],
    [body, "Guard is true. accuracy · float · " + result],
    ["print(accuracy)", "Output · " + result + " (" + pct(result) + ")"],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 4 ? result : null,
  }));
}
function bar(label, value, partial = false) {
  return `<div>${label} · ${pct(value)}</div><div class="tide ${partial ? "partial" : ""}" aria-hidden="true">${value === null ? "" : '<span style="width:' + pct(value) + '"></span>'}</div>`;
}
function distribution(s) {
  return `<h3>Rough-water share</h3>${bar("Historical · 5 of 20", stats[0].rough / stats[0].total)}${bar("Comparison · " + s.rough + " of " + s.total, s.rough / s.total)}
 <p>Each bar runs from 0 to 100%. The browser divides rough readings by all readings. The rest are calm. A change in the mix cannot tell us whether the warnings still work.</p>`;
}
function raw(panel, title = "Inspect all twenty readings") {
  return `<details><summary>${title}</summary><p>The model always predicts safe in calm water and unsafe in rough water. The inspection is the true outcome, also called a label.</p><table><caption>Sensor and inspection log</caption><thead><tr><th>No.</th><th>Sea</th><th>Guess</th><th>Label</th></tr></thead><tbody>${panel.map(([wave, y], i) => `<tr><th>${i + 1}</th><td>${wave ? "Rough" : "Calm"}</td><td>${wave ? "Unsafe" : "Safe"}</td><td>${y === null ? "Pending" : y ? "Unsafe" : "Safe"}</td></tr>`).join("")}</tbody></table></details>`;
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / WHAT CHANGED?</div><h2>Count the kinds of water</h2>
 <p>A buoy measures waves. Each reading is an input, also called a feature. A distribution tells us how often each kind occurs. Imagine four readings. A 1 means rough and a 0 means calm.</p>
 ${code("waves = [0, 0, 1, 0]\nshare = sum(waves) / len(waves)\nprint(share)")}
 <p>Line 1 names a list of whole numbers. Brackets hold the list and commas separate readings. On line 2 sum adds the ones and len counts every reading. Division gives 1 ÷ 4 = 0.25. Line 3 displays that decimal. Multiply by 100 for 25%.</p>
 ${code("Earlier  ■□□□  25%\nLater    ■■■□  75%")}
 <p>Each square is one reading. Filled squares mean rough. Changing the mix like this is input drift, also called data drift. The difference is 75 − 25 = 50 percentage points.</p></section>
 <section><h2>Check the same conditions</h2><p>Suppose three of four rough readings used to be unsafe. Now only one of four is unsafe. The same input has a different relationship to the outcome. A lasting shift of this kind is concept drift. Small samples alone cannot prove it.</p>
 ${code("rough = 4\nunsafe_among_rough = 1\nrate = unsafe_among_rough / rough\nprint(rate)")}
 <p>The first two assignments count the group and the unsafe events within it. Underscores join words in one name. Divide by the group count to get the rate among rough readings. Print shows 0.25. Using all readings would answer a different question. Without any rough readings the rate is unknown.</p></section>
 <section><h2>When checks arrive late</h2><p>Inspections tell us whether a prediction matched. Two results may be known while another eight are still pending.</p>
 ${code("known = 2\nmatches = 1\nrate = matches / known if known else None\nprint(rate)")}
 <p>Save the two counts first. Read the third line from if. A nonzero integer counts as true, so Python uses the division on the left and prints 0.5. Change known and matches to zero and it uses the value after else instead. None means no score yet. Without this guard, dividing by zero raises ZeroDivisionError.</p><p>Early checks may favor easy readings. Label partial scores as provisional and compare complete weeks before raising a performance alarm.</p>
 ${next("Evidence", "Inspect the buoy log")}</section>`;
}
function evidence(c, { note, btn, code, feedback, next, link }) {
  return `<section><h2>Week 1 → week 3</h2><p>The buoy warns on every rough reading. It never warns on a calm reading. Inspectors later report whether the crossing was unsafe. Only the first ten reports have arrived for week 3.</p>
 ${distribution(stats[4])}${raw(rows[4])}
 <h3>Reconstruct the report</h3><p>Week 3 has five calm readings confirmed safe and five inspected rough readings, two confirmed unsafe. The other ten rough readings are pending.</p>
 ${c.mode === 0 ? "<p>Count one match for each safe calm crossing and each unsafe rough crossing.</p>" : ""}
 ${note("before", "Historical rough share (%)")}${note("after", "Recent rough share (%)")}${note("partial", "Provisional accuracy among inspected readings (%)")}
 ${btn("driftMath", "Check percentages")}<p id="reconcile" role="status">${feedback}</p></section>
 <section><h2>Predict the monitor output</h2>${code(
   steps({ trace: "broken" })
     .map((t) => t.src)
     .join("\n"),
 )}
 <p>total counts sensor readings. known counts completed inspections. correct counts confirmed matches. The monitor prints a fraction.</p>
 ${note("prediction", "What will print? Could missing labels alone explain the entire decline?")}${link("Start", "Review the conditional expression")}${next("Debugger", "Trace week 3")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body),
      run = parse(c.body);
    return `<h3>${passed(c) ? "✓ Monitoring checks passed" : "Review the denominator"}</h3>
 ${tests.map((ok, i) => '<p class="' + (ok ? "good" : "bad") + '">' + (ok ? "✓ " : "× ") + ["Complete history", "Partial inspections", "No labels yet", "New partial batch", "Confirmed zero matches"][i] + "</p>").join("")}
 <p>Week 3 · original 35% → edit ${pct(run(stats[4]))}. With no inspections the edit reports ${pct(run(stats[5]))}. A pending result is different from a measured zero.</p>`;
  } catch (e) {
    return e.message;
  }
}
function workshop(c, { note, btn, next, code }) {
  return `<section><h2>Repair the monitoring rule</h2><p>Edit the assignment on line 4. Keep correct as the numerator. The local interpreter accepts total or known in each count position. Keep the if, else and None so weeks without inspections can wait.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${note("edit", "Your Python assignment")}</section></div>
 <div class="actions">${btn("driftTests", "Test monitor", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "Can we call a pending reading wrong?",
   "Use only readings that could contribute a confirmed match.",
   "The guard must check the divisor before division.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(reference) : ""}
 <div id="driftResults" role="status">${results(c)}</div>${next("Model", "Investigate the remaining drop")}</section>`;
}
function lab(c, { btn, note, feedback, link, code }) {
  const s = stats[c.scenario],
    week = c.arrived ? 3 : 4;
  const toggle = (a, label, on) =>
    btn(
      a,
      label + (on ? " · on" : " · off"),
      on ? "selected" : "",
      "aria-pressed=" + !!on,
    );
  const noise = rows[0].map((pair, i) => (i === 15 ? [1, 0] : pair));
  const transient = inspect(noise);
  return `<section><div class="tag">CONTROLLED SIMULATION</div><h2>Two ways to lose ten points</h2>
 <p>Keep the warning rule fixed. Log the historical run with both switches off. Change one switch at a time and log all four combinations. These synthetic runs have complete labels.</p>
 <p>Mix changes how often water is rough. Relationship changes how often rough crossings are unsafe. Calm crossings stay safe throughout.</p>
 <div class="actions">${toggle("changeMix", "Change mix", c.scenario & 1)}${toggle("changeLink", "Change relationship", c.scenario & 2)}</div>
 <div role="status"><h3>${labels[c.scenario]} · ${s.correct}/20 correct · ${pct(s.accuracy)}</h3>
 ${distribution(s)}
 <h3>Unsafe among rough readings</h3>${bar("Historical · 4 of 5", 0.8)}${bar("Comparison · " + s.hits + " of " + s.rough, s.hits / s.rough)}
 <p>Both bars run from 0 to 100%. The browser divides unsafe rough crossings by rough readings. This compares like conditions. A change here could also reflect new inspection rules.</p></div>
 ${raw(rows[c.scenario], "Inspect simulated readings")}
 ${btn("logDrift", "Log scenario", "primary")}<p id="reconcile" role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <h3>Run history</h3>${c.experiments
   .map((x) => {
     const r = stats[labels.indexOf(x)];
     return `<p>${x} · ${pct(r.accuracy)} correct<br>Rough ${pct(r.rough / r.total)} · Unsafe when rough ${pct(r.hits / r.rough)}</p>`;
   })
   .join("")}
 ${note("explanation", "Why can two runs score 85% for different reasons? Which comparison separates them?")}</section>
 <section><h2>Let the reports arrive</h2><p>These are the simulated weekly logs scored by the verified reference. Each bar spans 0–100% correct. Stripes indicate a partial score. No labels means no bar. Weeks are listed in time order.</p>
 ${btn("arrival", c.arrived ? "Rewind inspections" : "Receive ten inspections", "primary")}
 <div role="status">${[0, 1, week, 5]
   .map((k, i) => {
     const r = stats[k];
     return bar(
       "Week " +
         (i + 1) +
         " · " +
         r.known +
         "/20 inspected" +
         (k === 4 ? " · provisional" : ""),
       r.accuracy,
       k === 4,
     );
   })
   .join("")}
 <p>${c.arrived ? "Week 3 now has six unsafe rough crossings out of fifteen. Five calm matches plus six rough matches give eleven correct. The sensor readings never changed. Compare weeks 2 and 3. Both have fifteen rough crossings, but the unsafe count among them fell from twelve to six." : "The early sample includes all five calm crossings and only five of fifteen rough ones. Its accuracy may be misleading."}</p></div>
 ${raw(rows[week], "Inspect week 3 readings")}</section>
 <section><h2>Set a monitoring trigger</h2><p>Compare each complete week with week 1 (95%). Subtract the current percentage from 95. Investigate when the drop reaches your chosen number of percentage points. For example, 95 − 85 = 10 points.</p>
 ${code("baseline = 95\ncurrent = 85\ndrop = baseline - current\nalert = drop >= " + c.limit)}
 <p>The first two lines store percentages. The third subtracts them. The last compares the drop with your limit using greater than or equal to. True means investigate. False means keep watching.</p>
 <div class="actions">${[5, 15, 45].map((x) => btn("trigger" + x, x + " points", c.limit === x ? "selected" : "", "aria-pressed=" + (c.limit === x))).join("")}</div>
 <div role="status"><p>Week 2 · ${alertFor(stats[1], c.limit)}<br>Week 3 · ${alertFor(stats[week], c.limit)}<br>Week 4 · ${alertFor(stats[5], c.limit)}</p>
 <h3>False alarm check</h3><p>In a separate illustration, one historical match becomes a miss by chance. Assume no lasting change. Accuracy is ${pct(transient.accuracy)}. Rule response · ${alertFor(transient, c.limit)}.</p></div>
 <p>Limits tried · ${c.triggers.join(", ") || "None yet"}</p><p>Select a limit to record your choice. Try a sensitive limit and a high one. A small drop can be noise. Waiting for a large drop can hide genuine harm. An alert requests investigation. It cannot establish the cause or justify automatic retraining.</p>
 <details><summary>How to check an alert</summary><p>First compare the buoy with an independent wave gauge. If the readings agree, ask inspectors to rescore old and new crossings under one rule. If the difference survives, monitor another complete week under similar conditions. Each step rules out a different explanation.</p></details>
 ${note("follow", "Justify your trigger. What might cause a false alarm? Which labels, sensors or future weeks would you check next?")}
 ${c.mode === 3 ? "Practice only" : btn("driftFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="driftStatus" role="status">${feedback.startsWith("Logged") ? "" : feedback}</p>${link("Repair", "Review monitor")}</section>`;
}
export function page(c, ui) {
  switch (c.page) {
    case "Desk":
      return `<article class="hero coast"><div class="tag">CASE 011 &nbsp; / &nbsp; NORTH CHANNEL</div><h1>The Changing World</h1><p>A coastal warning system reports a fall from 95% to 35% accuracy. Rough seas are more common, and half the inspections are late. Should the crew replace the model?</p><div class="actions">${ui.next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Buoy 07 · incident log</h2><p>The warning rule has stayed fixed for four weeks. Separate a counting error from changes in the water and the risks it signals.</p><p>Fictional sensor logs · local calculations checked against Python.</p>${ui.link("Evidence", "Inspect the readings")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger": {
      const h = steps(c);
      return `<section><h2>Trace the incomplete week</h2><p>Local browser replay. The highlight marks the line just run. Select a line to pause after it.</p>
 ${playback(c, ui, h, c.step >= 3 && h[4].output !== stats[4].accuracy ? '<p class="bad">First divergence at line 4 · check which readings entered the denominator.</p>' : "")}
 ${ui.note("diagnosis", "What did the monitor assume about pending inspections? What if none arrive?")}${ui.next("Repair", "Fix the denominator")}</section>`;
    }
    case "Repair":
      return workshop(c, ui);
    case "Model":
      return lab(c, ui);
  }
}

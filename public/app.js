import * as qualification from "./qualification.js";
import * as investigator from "./investigator.js";
import * as regression from "./regression.js";
import * as attribution from "./attribution.js";
import * as brain from "./brain.js";
import * as drift from "./drift.js";
import * as flare from "./flare.js";
import * as clue from "./clue.js";
import * as pipeline from "./pipeline.js";
import * as genius from "./genius.js";
import * as memoriser from "./memoriser.js";
import * as minority from "./minority.js";
import * as matrix from "./matrix.js";
import * as alarm from "./alarm.js";
import { score, simulate, verify } from "./engine.js";
import { lessons, guide } from "./lessons.js";
const { cases, original, reference } = await (
  await fetch("./data.json")
).json();
const $ = (q) => document.querySelector(q),
  main = $("main");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = {
  Desk: "M3 4H21V17H3ZM8 21H16M12 17V21",
  Start: "M5 4H18V20H5Q2 18 5 16H18M8 8H15M8 12H13",
  Cases: "M2 6H10L12 8H22V20H2ZM2 10H22",
  Evidence: "M9 3H15M10 3V10L4 20H20L14 10V3M8 14H16",
  Debugger: "M7 8L2 12L7 16M17 8L22 12L17 16M14 4L10 20",
  Model: "M12 2L22 8L12 14L2 8ZM2 12L12 18L22 12M2 16L12 22L22 16",
  Repair:
    "M15 4A6 6 0 0 0 9 12L3 18L6 21L12 15A6 6 0 0 0 20 8L16 11L13 8L17 4Z",
  Challenges: "M4 22V3M4 4Q8 1 13 4T21 4V14Q17 17 13 14T4 14",
  Knowledge: "M12 6Q7 2 2 5V19Q7 16 12 20Q17 16 22 19V5Q17 2 12 6V20",
  Progress: "M4 20V14M10 20V9M16 20V4M22 20V11",
  Settings:
    "M12 2V5M12 19V22M2 12H5M19 12H22M5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  Arrow: "M4 12H20M14 6L20 12L14 18",
  Data: "M3 4H21V20H3ZM3 10H21M9 4V20M3 15H21",
};
const icon = (k) =>
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';
const pages = {
  Start: "Start Here",
  Desk: "Investigation Desk",
  Cases: "Case Library",
  Evidence: "Evidence Laboratory",
  Debugger: "Python Debugger",
  Model: "Model Inspector",
  Repair: "Repair Workshop",
  Challenges: "Independent Challenges",
  Knowledge: "Knowledge Library",
  Progress: "Learning Progress",
  Settings: "Settings",
};
const casesById = {
  16: {
    title: "017 · Last Signal",
    engine: qualification,
    page: qualification.page,
    prefix: "qa",
  },
  14: {
    title: "015 · Whiteout",
    engine: investigator,
    page: investigator.page,
    prefix: "inv",
  },
  15: {
    title: "016 · Overtime",
    engine: investigator,
    page: investigator.page,
    prefix: "inv",
  },
  13: {
    title: "014 · The Regression",
    engine: regression,
    page: regression.page,
    prefix: "reg",
  },
  12: {
    title: "013 · Inside the Black Box",
    engine: attribution,
    page: attribution.page,
    prefix: "attr",
  },
  11: {
    title: "012 · The Unstable Brain",
    engine: brain,
    page: brain.page,
    prefix: "brain",
  },
  10: {
    title: "011 · The Changing World",
    engine: drift,
    page: drift.page,
    prefix: "drift",
  },
  9: {
    title: "010 · The Confident Liar",
    engine: flare,
    page: flare.page,
    prefix: "flare",
  },
  8: {
    title: "009 · The Wrong Clue",
    engine: clue,
    page: clue.page,
    prefix: "clue",
  },
  7: {
    title: "008 · The Broken Pipeline",
    engine: pipeline,
    page: pipeline.page,
    prefix: "pipe",
  },
  6: {
    title: "007 · The Apparent Genius",
    engine: genius,
    page: genius.page,
    prefix: "leak",
  },
  5: {
    title: "006 · The Memoriser",
    engine: memoriser,
    page: memoriser.page,
    prefix: "memorise",
  },
  2: { title: "003 · False Alarm", engine: alarm, page: alarm.alarmPage },
  3: {
    title: "004 · Evidence Matrix",
    engine: matrix,
    page: matrix.matrixPage,
    prefix: "matrix",
  },
  4: {
    title: "005 · The Forgotten Minority",
    engine: minority,
    page: minority.page,
    prefix: "rescue",
  },
};
const modes = ["Guided", "Assisted", "Independent", "Free experiment"];
const blank = (id = 0, mode = id ? 2 : 0) => ({
  id,
  mode,
  page: "Desk",
  lesson: 0,
  marks: [],
  help: 0,
  body: "    correct += 1",
  notes: {},
  tests: [],
  experiments: [],
  viewed: [],
  step: 0,
  trace: "broken",
  points: [],
  done: false,
});
const key = "bb07";
let db = { version: 1, current: blank(), history: [], speed: 900 };
function read(raw) {
  const data = JSON.parse(raw);
  if (
    data?.version !== 1 ||
    !Array.isArray(data.history) ||
    ![400, 900, 1600].includes(data.speed)
  )
    throw Error("Unsupported file version or speed.");
  for (const c of [data.current, ...data.history]) {
    const template = blank();
    if (
      !c ||
      Object.keys(template).some(
        (k) =>
          typeof c[k] !== typeof template[k] ||
          c[k] === null ||
          Array.isArray(c[k]) !== Array.isArray(template[k]),
      ) ||
      !Object.hasOwn(pages, c.page) ||
      ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].includes(
        c.id,
      ) ||
      !Object.hasOwn(modes, c.mode) ||
      !Number.isInteger(c.mode) ||
      !Number.isInteger(c.lesson) ||
      !lessons[c.lesson] ||
      ![0, 1, 2, 3, 4].includes(c.help) ||
      !["broken", "fixed", "proposal"].includes(c.trace) ||
      !Number.isInteger(c.step) ||
      c.step < 0 ||
      c.marks.some((v) => !["Match", "Miss", null].includes(v)) ||
      c.points.some((v) => !Number.isInteger(v)) ||
      c.tests.some(
        (t) => typeof t?.body !== "string" || typeof t.ok !== "boolean",
      ) ||
      c.experiments.some((e) => typeof e !== "string") ||
      Object.values(c.notes).some((n) => typeof n !== "string")
    )
      throw Error("Invalid attempt structure.");
    if (
      c.marks.length > (cases[c.id]?.p.length ?? 0) ||
      !c.viewed.every((v) => typeof v === "string") ||
      c.body.length > 160
    )
      throw Error("Invalid content");
    if (c.trace === "fixed" && c.help < 4) c.trace = "broken";
    if (c.id >= 3) casesById[c.id].engine.restore(c);
    else if (c.id === 2) {
      if (
        ![4, 5, 6].includes(c.sample) ||
        ![40, 60, 80].includes(c.limit) ||
        c.experiments.some((x) => !["40", "60", "80"].includes(x)) ||
        c.step > 3 ||
        c.notes.edit !== c.body
      )
        throw Error("Invalid rover state");
      if (c.trace === "proposal") alarm.compare(c.body);
      c.done = c.done && alarm.complete(c);
    } else c.done = c.done && passed(c);
  }
  return data;
}
try {
  if (localStorage.getItem(key)) db = read(localStorage.getItem(key));
} catch {
  $("#save").textContent = "Storage unavailable or unreadable";
}
let s = db.current,
  timer,
  feedback = "",
  error = "",
  trial = "";
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    $("#save").textContent = "✓  Saved locally";
  } catch {
    $("#save").textContent = "Save failed · export progress";
  }
}
function fresh(id, mode) {
  db.history.push(s);
  s = db.current = blank(id, mode);
  if (id >= 3) casesById[id].engine.initialize(s);
  if (id >= 14)
    s.replay = db.history.some(
      (c) =>
        c.id === id &&
        (c.help || c.tests.length || c.experiments.length || c.traced),
    );
  if (id === 2) {
    s.body = s.notes.edit = alarm.original;
    s.limit = 60;
    s.sample = 5;
  }
  if (id === 1) s.body = cases[1].original.split("\n").slice(2, 4).join("\n");
  trial = "";
  go("Desk");
}
const btn = (a, t, cl = "", attr = "") =>
  `<button data-action="${a}" class="${cl}" ${attr}>${t}</button>`;
const link = (k, t = pages[k], cl = "") =>
  `<button data-go="${k}" class="${cl}">${t}</button>`;
const next = (k, t) => link(k, t + " " + icon("Arrow"), "primary");
const code = (x) => "<pre>" + esc(x) + "</pre>";
const note = (k, t) =>
  `<label>${t}<textarea data-note="${k}" rows="${k === "edit" && s.id >= 6 ? 5 : 2}" maxlength="${k === "edit" ? 160 : 4000}" autocapitalize="off" autocorrect="off">${esc(s.notes[k] || "")}</textarea></label>`;
function go(k) {
  if (k !== s.page)
    main.querySelectorAll("details[open]").forEach((d) => (d.open = false));
  s.page = k;
  feedback = error = "";
  $("#menu").setAttribute("aria-expanded", "false");
  $("nav").classList.remove("open");
  render();
  main.focus();
  window.scrollTo(0, 0);
}
const title = () => (s.id ? "The Goal Judge" : "The Miscount");
const cas = () => cases[s.id];
const lists = () =>
  `predictions = [${cas().p.join(", ")}]\nactual = [${cas().a.join(", ")}]`;
const proposal = () => original.replace("    correct += 1", () => s.body);
const pair = (x, y) => (x === y ? "Match" : "Miss");
function evidence() {
  const { p, a } = cas();
  const marked = p.filter((_, i) => s.marks[i]).length;
  return `<section class="board"><div class="row"><h2>${icon("Data")} Prediction evidence</h2><small>${marked} / ${p.length} reviewed</small></div>
 <p>Compare each AI guess with the observed result. Choose Match for equal labels or Miss for different labels.</p>
 <div class="grid labels"><span>Index</span><span>Prediction</span><span>Actual</span><span>Your verdict</span></div>
 ${p.map((x, i) => `<div class="grid"><span>${i}</span><b>${x}</b><b>${a[i]}</b><select aria-label="Index ${i} prediction ${x} actual ${a[i]}" data-mark="${i}"><option value="">Review</option>${["Match", "Miss"].map((v) => "<option " + (s.marks[i] === v ? "selected" : "") + ">" + v + "</option>").join("")}</select></div>`).join("")}
 <div class="row foot">${btn("check", "Check verdicts")}${link("Evidence", "Open lab ↗", "quiet")}</div><div role="status">${feedback}</div></section>`;
}
function desk() {
  return `<article class="hero ${s.id ? "pitch" : ""}"><div class="tag"><span>CASE 00${s.id + 1}</span> / &nbsp; ${s.done ? "CLOSED" : "OPEN INVESTIGATION"}</div><h1>${title()}</h1>
 <p>${s.id ? "A football AI reports perfect goal detection. Audit its score against the referee’s decisions." : "An orbital AI developer reports 100% accuracy detecting craters. Five scans are on file. Does the evidence support the claim?"}</p>
 <div class="actions">${next(s.mode >= 2 ? "Evidence" : "Start", s.mode >= 2 ? "Inspect evidence" : s.viewed.includes("Start") ? "Resume foundations" : "Start investigation")}<span>◷ &nbsp;10–20 min</span></div>
 ${s.id ? "" : '<span class="telemetry">＋ &nbsp; ORBITER &nbsp; / &nbsp; AX–07</span>'}</article>
 <div class="split">${evidence()}<section class="claim"><div class="tag">INCIDENT REPORT</div><h2>Reported accuracy</h2><div class="dial"><strong>100%</strong><small>5 / 5 correct</small></div><div class="flag">◇ &nbsp; ${s.tests.at(-1)?.ok ? "Audit available in workshop" : "Unverified claim"}</div><hr><h3>Reading the labels</h3><p><b>1</b> &nbsp; ${s.id ? "Goal" : "Crater detected"}<br><b>0</b> &nbsp; ${s.id ? "No goal" : "No crater"}</p><small>Fictional report · Synthetic data</small></section></div>`;
}
function start() {
  const [name, intro, src, why] = lessons[s.lesson];
  return `<section><div class="tag">PYTHON FOUNDATIONS &nbsp; / &nbsp; ${s.lesson + 1} OF 7</div><h1>${name}</h1><p>${intro}</p>${code(src)}<ol>${why
    .split("|")
    .map((x) => "<li>" + x + "</li>")
    .join(
      "",
    )}</ol><div class="actions">${s.lesson ? btn("prev", "Previous") : ""}${s.lesson === 6 ? next("Evidence", "Review the scans") : btn("next", "Next example " + icon("Arrow"), "primary")}</div></section>`;
}
function lab() {
  const { p, a } = cas();
  return `<section><h2>Read the two lists</h2><p>The model supplied predictions. ${s.id ? "A referee" : "A human reviewer"} supplied actual labels. 1 means ${s.id ? "goal" : "crater"}, 0 means absent. Compare values at the same position, starting at index 0.</p>${code(lists())}<p>These are frozen synthetic observations. No model is running.</p></section>${evidence()}
 <section><h2>Predict the total</h2>${note("math", "How many matches? Divide by the number of pairs. What percentage do you expect?")}${note("percent", "Percentage as a number without the % sign")}${next("Debugger", "Inspect the evaluator")}</section>
 <section><h2>Controlled experiment</h2><p>Change one prediction, holding all observations fixed. Compare the true match count with the developer’s count. This sandbox never changes your assessment.</p>
 ${p.map((_, i) => btn("flip" + i, "Flip " + i)).join(" ")}<details><summary>Test custom data against your edit</summary><p>Enter two lists such as [1, 0] and [0, 0]. Use up to 50 pairs. Try [] to test an empty list.</p>${note("guesses", "Predictions")}${note("labels", "Actual")}${btn("sandbox", "Calculate")}</details><p role="status">${esc(trial)}</p><details><summary>Experiment history</summary>${s.experiments.map((x) => "<p>" + esc(x) + "</p>").join("")}</details></section>`;
}
function model() {
  const { p, a } = cas();
  return `<section><h2>Frozen model output</h2>${code(lists())}<p>The model made these guesses before scoring began. The evaluator is a separate program. Compare the same two lists before and after each change.</p><p>These few fictional labels cannot tell us how well the model will work tomorrow. A bad guess and a bad reference label can look alike. Ask a second reviewer to check the original images before blaming the model.</p>${next("Evidence", "Compare pairs")}</section>`;
}
function trace() {
  if (casesById[s.id]) return casesById[s.id].engine.steps(s);
  const c = cas();
  return s.trace === "proposal" ? simulate(s.body, c.p, c.a) : c[s.trace];
}
function expected(i) {
  return i == null
    ? 0
    : score(cas().p.slice(0, i + 1), cas().a.slice(0, i + 1));
}
function debug() {
  let steps;
  try {
    steps = trace();
  } catch (e) {
    s.trace = "broken";
    error = esc(e.message);
    steps = trace();
  }
  s.step = Math.min(s.step, steps.length - 1);
  const t = steps[s.step],
    old = steps[s.step - 1],
    i = t.i,
    c = cas();
  const src =
    s.trace === "proposal"
      ? proposal()
      : s.trace === "fixed"
        ? reference
        : c.original;
  const lines = src.split("\n");
  const first = steps.findIndex(
    (v, j) =>
      v.i !== null && steps[j + 1]?.line === 2 && v.correct !== expected(v.i),
  );
  const action =
    t.line === 1
      ? "Initialise the count."
      : t.line === 2
        ? steps[s.step + 1].accuracy !== null
          ? "No indexes remain. Leave the loop."
          : "Take the next index from range."
        : t.condition !== null
          ? t.condition
            ? "True · enter the block."
            : "False · skip the block."
          : t.output
            ? "Print the decimal share."
            : t.accuracy !== null
              ? "Divide " + t.correct + " by " + c.p.length + "."
              : "Store the new count.";
  return `<section><h2>Trace the score</h2>${s.mode === 0 ? "<p>Read from top to bottom. Predict what prints before stepping. A program can run without exceptions and still give the wrong answer.</p>" : ""}${note("prediction", "What will print? Why?")}
 <div class="actions">${["broken", "proposal", ...(s.help === 4 ? ["fixed"] : [])].map((k, j) => btn(k, ["Original", "My repair", "Reference"][j], s.trace === k ? "selected" : "")).join("")}</div>
 <p>${s.trace === "proposal" ? "Live browser simulation · limited grammar" : "Recorded CPython 3.12 · frozen inputs"} · The highlighted line just ran. Select a line to set a breakpoint and pause after it runs. The arrow shows the previous and current values.</p>${code(lists())}
 <div class="trace">${lines.map((l, j) => btn("line" + (j + 1), (s.points.includes(j + 1) ? "● " : "  ") + (j + 1) + "   " + esc(l), t.line === j + 1 ? "current" : "", 'aria-pressed="' + s.points.includes(j + 1) + '"')).join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", s.step ? "" : "disabled")}${btn("step", "Step →", "primary", s.step === steps.length - 1 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", s.step === steps.length - 1 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((v, j) => '<option value="' + v + '" ' + (db.speed === v ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][j] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${s.step + 1} / ${steps.length} · ${action}</p>${code("correct (int)  " + (old?.correct ?? "—") + " → " + t.correct + "\ni (int)        " + (old?.i ?? "—") + " → " + (i ?? "—") + (i === null ? "" : "   · visit " + (i + 1) + " of " + c.p.length + "\npredictions[" + i + "] = " + c.p[i] + "   actual[" + i + "] = " + c.a[i]) + "\naccuracy (float) " + (old?.accuracy ?? "—") + " → " + (t.accuracy ?? "—") + "\nOutput  " + (t.output ?? "—"))}
 ${first >= 0 && s.step >= first ? '<p class="bad">First divergence at step ' + (first + 1) + " · After index " + steps[first].i + " expected " + expected(steps[first].i) + " matches, recorded " + steps[first].correct + ".</p>" : ""}</div>
 <details><summary>Execution history</summary>${steps
   .slice(0, s.step + 1)
   .map((v, j) =>
     btn(
       "jump" + j,
       "Step " + (j + 1) + " · line " + v.line + " · count " + v.correct,
     ),
   )
   .join("")}</details>
 ${s.trace === "broken" ? "<details " + (s.mode === 0 ? "open" : "") + "><summary>Explain each line</summary><ol>" + (s.id ? [guide[0], guide[1], "Compare the items named on each side. Which list is used twice?", guide[2], ...guide.slice(3)] : guide).map((x) => "<li>" + x + "</li>").join("") + "</ol></details>" : ""}
 ${note("hypothesis", "Which instruction could explain the discrepancy?")}${next("Repair", "Test a repair")}</section>`;
}
function passed(c) {
  const t = c.tests.at(-1);
  if (!t?.ok || t.body !== c.body) return false;
  try {
    return verify(c.body, cases[c.id].p, cases[c.id].a).every((v) => v.ok);
  } catch {
    return false;
  }
}
function results() {
  if (s.tests.at(-1)?.body !== s.body) return "";
  let rows;
  try {
    rows = verify(s.body, cas().p, cas().a);
  } catch (e) {
    return '<p class="bad">' + esc(e.message) + "</p>";
  }
  const valid = passed(s),
    n = rows[0].actual,
    len = cas().p.length;
  return `<h2 class="${valid ? "good" : "bad"}">${valid ? "✓ Verified on the test suite" : "Review the failed checks"}</h2>
 ${
   valid
     ? `<p>Same predictions · ${n} correct · ${len - n} incorrect</p>${[
         ["Original", len],
         ["Repair", n],
       ]
         .map(
           ([k, v]) =>
             `<p>${k} · ${v} / ${len} = ${v / len} = ${+((100 * v) / len).toFixed(2)}%</p><div class="bar" style="width:${(100 * v) / len}%"></div>`,
         )
         .join(
           "",
         )}<p>Bar length shows the fraction counted, from 0 to 100%. The browser compares both counters on the same labels. This measures a scoring change only. It cannot establish future performance.</p>`
     : "<p>Trace the first row where the running count differs. Try a single wrong guess on paper.</p>"
 }
 <p>Expected counts use a separate browser comparison. Every intermediate total must also agree. Invalid inputs must stop at the shared guard before scoring.</p>
 ${rows.map((r) => `<details><summary class="${r.ok ? "good" : "bad"}">${r.ok ? "✓" : "×"} ${r.name} · expected ${r.expected ?? "rejection"} → ${esc(r.actual)}</summary>${code(JSON.stringify(r.x) + " vs " + JSON.stringify(r.y))}</details>`).join("")}`;
}
function repair() {
  return `<section><h2>Repair the loop body</h2><p>Edit the indented lines only. The lab interprets a small Python subset locally in JavaScript. No Python runtime is loaded.</p>
 ${s.mode === 0 ? "<p>Each visit should add one only for a matching pair. Review the badge example in Start Here if you need help with decisions.</p>" : ""}
 <details><summary>Accepted instructions &amp; validation</summary><p>Use four spaces per level. An optional if line compares predictions[i], actual[i], a fixed single-digit index item or 0 or 1 with ==, !=, &lt;, &gt;, &lt;= or &gt;=. End it with a colon. Use one correct += digit or correct = digit line. Inputs must be equal, nonempty lists of binary integers.</p></details>
 ${note("diagnosis", "What is wrong with the original count?")}${code(lists() + "\n" + original.split("\n").slice(0, 2).join("\n"))}
 <label>Loop body<textarea id="body" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="160" rows="3">${esc(s.body)}</textarea></label>
 ${btn("indent", "Add 4 spaces")}${code(original.split("\n").slice(-2).join("\n"))}
 <div class="actions">${btn("verify", "Run tests", "primary")}${btn("inspect", "Trace edit")}${s.help < 4 ? btn("hint", s.help === 3 ? "Reveal reference" : "Hint " + (s.help + 1) + " / 3") : ""}</div>
 ${[
   "Find a mismatched pair. Should it count?",
   "Which list does the original loop never read?",
   "Use if with == on two items at index i. Indent the clicker one extra level.",
 ]
   .slice(0, s.help)
   .map((x) => "<p>" + x + "</p>")
   .join("")}
 <div id="results" role="status">${results()}</div></section>
 <div class="compare"><section>Original${code(cas().original)}</section><section>Proposal${code(proposal())}</section>${s.help === 4 ? "<section>CPython reference" + code(reference) + "<p>First compare the two indexed labels. Only True reaches the extra indentation. Without the test every visit counts.</p></section>" : ""}</div>
 <section><h2>Case notes</h2>${note("explanation", "Why did the score change while the model stayed the same? What remains uncertain?")}${s.mode === 3 ? "Free experiments are excluded from assessment." : '<span id="completion">' + (s.done ? "✓ Case saved. " + link("Challenges", "Try another case") : btn("close", "Complete investigation", "primary")) + "</span>"}<p role="status">${feedback}</p></section>`;
}
function register(c) {
  const hidden = c !== s && s.id >= 14 && s.mode === 2 && c.id === s.id;
  if (hidden)
    return "<section>Previous work hidden during this independent attempt. Review it from another case.</section>";
  if (casesById[c.id])
    return `<section><h2>${casesById[c.id].title} · ${modes[c.mode]}</h2><p>${c.done ? "Completed" : "Open"} · ${c.help === 4 ? "Reference viewed" : c.help + " hints"} ${c.support ? "· learning support used" : ""}</p>${
      c.mode === 3
        ? "Practice only"
        : casesById[c.id].engine
            .levels(c)
            .map(
              (v, i) =>
                "<p>" +
                [
                  "Python programming",
                  "Mathematics and statistics",
                  "AI engineering",
                  "Debugging and investigation",
                ][i] +
                " · " +
                v +
                " / 7</p>",
            )
            .join("")
    }${c.id >= 14 ? casesById[c.id].engine.review(c, esc, code) : ""}${c.id === 10 ? "<p>Scenarios logged · " + c.experiments.length + "/4<br>Trigger · " + (c.triggers.includes(c.limit) ? c.limit + " points" : "unselected") + "</p>" : ""}${c.id === 5 ? "<p>Runs · " + esc(c.experiments.join(", ")) + " · Final " + (c.final === undefined ? "unscored" : c.final + "/40 · seed " + c.seed) + "</p>" : ""}<details><summary>Evidence · ${c.tests.length} test runs</summary><p>Viewed · ${esc(c.viewed.join(", "))}</p>${Object.entries(
      c.notes,
    )
      .map(([k, v]) => "<p>" + esc(k) + " · " + esc(v) + "</p>")
      .join(
        "",
      )}${c.tests.map((t) => code((t.ok ? "Passed" : "Revise") + " · help " + esc(t.help) + " · " + t.body + (c.id === 13 ? "\n" + t.spec : ""))).join("")}</details></section>`;
  const verified = passed(c);
  const math =
    Number(c.notes.percent?.trim()) ===
    (100 * score(cases[c.id].p, cases[c.id].a)) / cases[c.id].p.length;
  const reviewed = cases[c.id].p.every(
    (x, j) => c.marks[j] === pair(x, cases[c.id].a[j]),
  );
  const independent = c.mode === 2 && !c.help && !c.support;
  return `<section><h2>Case 00${c.id + 1} · ${modes[c.mode]}</h2><p>${c.done ? "Completed" : "Open"} · ${c.help === 4 ? "Reference viewed" : c.help + " hints"} ${c.support ? "· learning support used" : ""}</p>
 ${
   c.mode === 3
     ? "Practice only"
     : [
         [
           "Python programming",
           verified ? 4 : 0,
           verified
             ? independent
               ? "Unassisted loop edit"
               : "Supported loop edit"
             : "No verified edit",
         ],
         [
           "Mathematics and statistics",
           math ? 4 : 0,
           math ? "Calculated percentage" : "Percentage pending",
         ],
         [
           "AI engineering",
           reviewed ? 2 : 0,
           reviewed ? "Compared labels" : "Pair review pending",
         ],
         [
           "Debugging and investigation",
           c.traced && verified ? 4 : 0,
           c.traced ? "Trace inspected" : "Trace pending",
         ],
       ]
         .map(
           ([k, v, t]) =>
             "<p>" + k + " · " + v + " / 7<br><small>" + t + "</small></p>",
         )
         .join("")
 }
 <details><summary>Evidence · ${c.tests.length} test runs</summary><p>Viewed · ${esc(c.viewed.join(", "))}</p>${Object.entries(
   c.notes,
 )
   .map(([k, v]) => "<p>" + esc(k) + " · " + esc(v) + "</p>")
   .join(
     "",
   )}${c.tests.map((t) => "<p>" + (t.ok ? "Passed" : "Revise") + " · help " + esc(t.help) + "</p>" + code(t.body)).join("")}</details></section>`;
}
function page() {
  if (casesById[s.id]) {
    const view = casesById[s.id].page(s, {
      btn,
      link,
      next,
      code,
      note,
      esc,
      timer,
      speed: db.speed,
      feedback,
    });
    if (view) return view;
  }
  switch (s.page) {
    case "Desk":
      return desk();
    case "Start":
      return start();
    case "Evidence":
      return lab();
    case "Debugger":
      return debug();
    case "Repair":
      return repair();
    case "Model":
      return model();
    case "Knowledge":
      return (
        "<section><h2>Foundation refreshers</h2>" +
        lessons.map(([k], j) => btn("lesson" + j, k)).join(" ") +
        "<p>Python is a programming language. CPython runs the original and reference scripts during development. Its line tracer records variable changes. A breakpoint tells the replay to pause. The browser uses JavaScript to interpret your edit and draw results. It cannot run other Python.</p></section>"
      );
    case "Challenges":
      return (
        investigator.library(btn) +
        qualification.library(btn) +
        ("<section><h2>The Goal Judge</h2><p>A referee questions a perfect score. Investigate six unfamiliar football decisions with hints off by default. Write a new loop body and verify it. Starting archives your current attempt.</p>" +
          btn("transfer", "Start independent case", "primary") +
          "</section>")
      );
    case "Cases":
      return (
        "<section><h2>001 · The Miscount</h2><p>Audit an orbital crater detector. Replay archives your attempt.</p>" +
        btn("case", "Start fresh") +
        "<h2>002 · The Goal Judge</h2>" +
        link("Challenges") +
        "<h2>003 · False Alarm</h2><p>Investigate a rover’s emergency brakes. Starting archives your current attempt.</p>" +
        btn("alarm", "Start False Alarm", "primary") +
        "<h2>004 · Evidence Matrix</h2><p>Audit a deep space receiver’s confusion matrix. Starting archives your current attempt.</p>" +
        btn("matrix", "Start Evidence Matrix", "primary") +
        "<h2>005 · The Forgotten Minority</h2><p>Audit a mountain rescue detector and repair a Python function. Starting archives your current attempt.</p>" +
        btn("rescue", "Start The Forgotten Minority", "primary") +
        "<h2>006 · The Memoriser</h2><p>Audit a football predictor with a perfect practice score. Starting archives your current attempt.</p>" +
        btn("memoriser", "Start The Memoriser", "primary") +
        "<h2>007 · The Apparent Genius</h2><p>Audit a warehouse robot’s perfect fault predictions. Starting archives your current attempt.</p>" +
        btn("genius", "Start The Apparent Genius", "primary") +
        "<h2>008 · The Broken Pipeline</h2><p>Trace a lunar lander’s fuel estimate. Starting archives your current attempt.</p>" +
        btn("pipeline", "Start The Broken Pipeline", "primary") +
        "<h2>009 · The Wrong Clue</h2><p>Investigate a kart skid detector. Starting archives your current attempt.</p>" +
        btn("clue", "Start The Wrong Clue", "primary") +
        "<h2>010 · The Confident Liar</h2><p>Audit a solar flare forecast. Starting archives your current attempt.</p>" +
        btn("flare", "Start The Confident Liar", "primary") +
        "<h2>011 · The Changing World</h2><p>Audit a coastal warning monitor. Starting archives your current attempt.</p>" +
        btn("drift", "Start The Changing World", "primary") +
        "<h2>012 · The Unstable Brain</h2><p>Audit a robot arm training run. Starting archives your current attempt.</p>" +
        btn("brain", "Start The Unstable Brain", "primary") +
        "<h2>013 · Inside the Black Box</h2><p>Audit an Antarctic flight explanation. Starting archives your current attempt.</p>" +
        btn("attribution", "Start Inside the Black Box", "primary") +
        "<h2>014 · The Regression</h2><p>Audit a radio telescope release. Starting archives your current attempt.</p>" +
        btn("regression", "Start The Regression", "primary") +
        "</section>" +
        investigator.library(btn) +
        qualification.library(btn)
      );
    case "Settings":
      return (
        (s.id === 16 && s.mode === 2 && !s.locked
          ? "<section>Audit viewer hidden during independent work. Open from another case.</section>"
          : '<section><h2>Read a flight audit</h2><label>Open audit without replacing progress<input type="file" id="flightRead" accept=".json"></label><pre id="auditRead" role="status"></pre></section>') +
        "<section><h2>Attempt settings</h2><p>Changing mode or restarting archives the current work. Guided includes prompts. Assisted leaves explanations folded. Independent starts without hints. Free experiment records no achievement.</p>" +
        btn("reset", "Restart case") +
        "<h2>Local progress</h2><p>Export before clearing your browser. Import replaces all local progress with your selected version 1 backup. Only use your own files.</p>" +
        btn("export", "Export JSON") +
        '<label>Import JSON<input type="file" id="import" accept=".json"></label><p role="status">' +
        feedback +
        "</p></section>"
      );
    case "Progress":
      return (
        "<section><p>0 unfamiliar · 1 recognition · 2 understanding · 3 prediction · 4 application · 5 diagnosis · 6 independent implementation · 7 transfer</p><p>These are evidence estimates per attempt. Written explanations and transfer need human review. These cases can demonstrate application up to level 4. No quiz credit.</p></section>" +
        register(s) +
        db.history
          .slice()
          .reverse()
          .map(
            (c) =>
              "<details><summary>Archived · Case " +
              String(c.id + 1).padStart(3, "0") +
              "</summary>" +
              register(c) +
              "</details>",
          )
          .join("")
      );
  }
}
function render() {
  const focus = document.activeElement?.dataset.action;
  const expanded = [...main.querySelectorAll("details[open]")].map(
    (d) => d.querySelector("summary").textContent,
  );
  if (
    s.id < 2 &&
    s.page === "Start" &&
    !s.viewed.includes(lessons[s.lesson][0])
  )
    s.viewed.push(lessons[s.lesson][0]);
  if (!s.viewed.includes(s.page)) s.viewed.push(s.page);
  if (!s.locked && s.mode === 2 && ["Start", "Knowledge"].includes(s.page))
    s.support = true;
  $("nav").innerHTML =
    Object.keys(pages)
      .slice(0, -1)
      .map(
        (k, j) =>
          (["WORKSPACE", "", "", "INVESTIGATION", "", "", "", "", "RESOURCES"][
            j
          ]
            ? '<div class="label">' +
              (j === 0
                ? "WORKSPACE"
                : j === 3
                  ? "INVESTIGATION"
                  : "RESOURCES") +
              "</div>"
            : "") + link(k, icon(k) + pages[k], s.page === k ? "active" : ""),
      )
      .join("") +
    "<footer>AI ENGINEERING ACADEMY<br>BUILD 07 &nbsp; / &nbsp; CAT. 03</footer>";
  $("#progress").innerHTML = icon("Progress") + "<span>Progress</span>";
  $("#settings").innerHTML = icon("Settings");
  const content = page();
  main.innerHTML = `<div class="row heading"><h1>${pages[s.page]}</h1><select id="mode" aria-label="Investigation mode">${modes.map((v, j) => '<option value="' + j + '" ' + (s.mode === j ? "selected" : "") + ">" + v + "</option>").join("")}</select></div>${error ? '<p role="alert" class="bad">' + error + "</p>" : ""}${content}`;
  if (focus)
    for (const d of main.querySelectorAll("details"))
      if (expanded.includes(d.querySelector("summary").textContent))
        d.open = true;
  if (focus)
    document
      .querySelector('[data-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  persist();
}
function pause() {
  clearInterval(timer);
  timer = null;
}
function advance() {
  const steps = trace();
  if (s.step < steps.length - 1) s.step++;
  if (s.points.includes(steps[s.step].line) || s.step === steps.length - 1)
    pause();
  if (
    s.step > 1 &&
    (s.id < 2 ||
      (s.trace === "broken" &&
        (s.id === 2
          ? s.sample === 5
          : s.id === 3
            ? s.step >= 8
            : s.id === 4
              ? s.sample === 1 && s.step >= 4
              : steps[s.step].output !== null)))
  )
    s.traced = true;
  render();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "menu") {
    if (timer) {
      pause();
      $("[data-action=run]").textContent = "Run";
    }
    b.setAttribute("aria-expanded", $("nav").classList.toggle("open"));
    return;
  }
  const running = timer;
  pause();
  if (b.dataset.go) return go(b.dataset.go);
  const a = b.dataset.action;
  const n = Number(a.match(/\d+$/)?.[0]);
  const { p, a: y } = cas() ?? {};
  if (a === "alarm") return fresh(2, 0);
  if (a === "matrix") return fresh(3, 0);
  if (a === "rescue") return fresh(4, 0);
  if (a === "memoriser") return fresh(5, 0);
  if (a === "genius") return fresh(6, 0);
  if (a === "pipeline") return fresh(7, 0);
  if (a === "clue") return fresh(8, 0);
  if (a === "flare") return fresh(9, 0);
  if (a === "drift") return fresh(10, 0);
  if (a === "brain") return fresh(11, 0);
  if (a === "attribution") return fresh(12, 0);
  if (a === "signal") return fresh(16, 2);
  if (a === "flightExport" && s.id === 16 && s.locked) {
    const file = document.createElement("a");
    file.download = "last-signal-v1.json";
    file.href = URL.createObjectURL(
      new Blob([qualification.file(s)], { type: "application/json" }),
    );
    file.click();
    setTimeout(() => URL.revokeObjectURL(file.href), 10000);
    return;
  }
  if (a === "snow" || a === "game") return fresh(a === "snow" ? 14 : 15, 2);
  if (a === "regression") return fresh(13, 0);
  if (s.id >= 3) {
    error = feedback = "";
    if (a === "inspect" || a === "proposal") {
      try {
        casesById[s.id].engine.parse(s.body, s.id);
      } catch (e) {
        error = e.message;
        render();
        return;
      }
    }
    const message = casesById[s.id].engine.action(s, a);
    if (message !== undefined) {
      feedback = message;
      render();
      return;
    }
  }
  if (s.id === 2) {
    feedback = error = "";
    if (a === "audit") s.notes.checked = "yes";
    if (a.startsWith("sample")) {
      s.sample = n;
      s.step = 0;
    }
    if (a.startsWith("limit")) {
      s.limit = n;
      if (!s.experiments.includes(String(n))) s.experiments.push(String(n));
    }
    if (a === "boundary")
      s.tests.push({ body: s.body, help: s.help, ok: alarm.valid(s.body) });
    if (a === "finish") {
      s.done = alarm.complete(s);
      feedback = s.done
        ? "✓ Case saved. Written reasoning awaits review."
        : "Check the original counts and prediction in Evidence, step through the original 60-point comparison and record your diagnosis in Debugger, pass the repair tests, then log all three settings and justify the lowest cost.";
      render();
      return;
    }
    if (a === "inspect" || a === "proposal") {
      try {
        alarm.compare(s.body);
      } catch (e) {
        error = e.message;
        render();
        return;
      }
    }
  }
  feedback = error = "";
  if (a === "prev" || a === "next") window.scrollTo(0, 0);
  if (a.startsWith("lesson")) {
    s.lesson = n;
    return go("Start");
  }
  if (a.startsWith("line"))
    s.points = s.points.includes(n)
      ? s.points.filter((v) => v !== n)
      : [...s.points, n];
  if (a.startsWith("jump")) s.step = n;
  if (a === "sandbox") {
    try {
      const x = JSON.parse(s.notes.guesses || "[]"),
        z = JSON.parse(s.notes.labels || "[]");
      if (x.length > 50) throw Error("Use 50 pairs or fewer.");
      const count = score(x, z);
      trial =
        JSON.stringify(x) +
        " vs " +
        JSON.stringify(z) +
        " · " +
        count +
        " matches / " +
        x.length +
        " = " +
        count / x.length +
        " · edited counter " +
        simulate(s.body, x, z).at(-1).correct +
        " · body " +
        s.body;
      s.experiments.push(trial);
    } catch (e) {
      trial = e instanceof SyntaxError ? "Use lists like [1, 0]." : e.message;
    }
  }
  if (a.startsWith("flip")) {
    const copy = p.slice();
    copy[n] = 1 - copy[n];
    trial =
      "Index " +
      n +
      " · [" +
      copy +
      "] vs [" +
      y +
      "] · matches " +
      score(p, y) +
      " → " +
      score(copy, y) +
      " · original counter " +
      simulate(cas().original.split("\n").slice(2, -2).join("\n"), copy, y).at(
        -1,
      ).correct +
      " (unchanged). Deterministic browser calculation.";
    s.experiments.push(trial);
  }
  switch (a) {
    case "next":
      s.lesson++;
      break;
    case "prev":
      s.lesson--;
      break;
    case "check": {
      const j = p.findIndex((x, i) => s.marks[i] !== pair(x, y[i]));
      feedback =
        j < 0
          ? "✓ All verdicts agree. Count your matches."
          : "Revisit index " +
            j +
            ". Compare " +
            p[j] +
            " with " +
            y[j] +
            ". Are they equal?";
      break;
    }
    case "step":
      return advance();
    case "run":
      if (!running) timer = setInterval(advance, db.speed);
      break;
    case "back":
      s.step--;
      break;
    case "restart":
      s.step = 0;
      break;
    case "broken":
    case "fixed":
    case "proposal":
      s.trace = a;
      s.step = 0;
      s.points = [];
      break;
    case "inspect":
      s.trace = "proposal";
      s.step = 0;
      s.points = [];
      return go("Debugger");
    case "hint":
      s.help++;
      break;
    case "indent": {
      const t = $("#body");
      t.setRangeText("    ", t.selectionStart, t.selectionEnd, "end");
      t.dispatchEvent(new Event("input", { bubbles: true }));
      t.focus();
      return;
    }
    case "verify": {
      let ok = false;
      try {
        ok = verify(s.body, p, y).every((r) => r.ok);
      } catch {}
      s.tests.push({ body: s.body, help: s.help, ok });
      break;
    }
    case "close":
      if (!passed(s))
        feedback = "Run the test suite successfully on the current edit first.";
      else if (
        !p.every((x, j) => s.marks[j] === pair(x, y[j])) ||
        Number(s.notes.percent) !== (100 * score(p, y)) / p.length
      )
        feedback =
          "Return to Evidence Laboratory. Check each verdict and enter the percentage as a number.";
      else if (
        !s.traced ||
        !["prediction", "diagnosis", "hypothesis", "explanation"].every((k) =>
          s.notes[k]?.trim(),
        )
      )
        feedback =
          "Record a prediction and hypothesis in Python Debugger, step twice and fill both workshop notes.";
      else s.done = true;
      break;
    case "case":
      return fresh(0, 0);
    case "reset":
      return fresh(s.id, s.mode);
    case "transfer":
      return fresh(1, 2);
    case "export": {
      const file = document.createElement("a");
      file.href = URL.createObjectURL(
        new Blob([JSON.stringify(db)], { type: "application/json" }),
      );
      file.download = "black-box-v1.json";
      file.click();
      setTimeout(() => URL.revokeObjectURL(file.href), 3000);
      return;
    }
  }
  render();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (s.done && $("#completion") && (t.id === "body" || t.dataset.note))
    $("#completion").innerHTML = btn(
      "close",
      "Complete investigation",
      "primary",
    );
  if (t.dataset.note) {
    if (timer) {
      pause();
      $("[data-action=run]").textContent = "Run";
    }
    s.notes[t.dataset.note] = t.value;
    if (s.id >= 3) {
      const prefix = casesById[s.id].prefix;
      feedback = "";
      if (s.id === 13 && ["spec", "edit"].includes(t.dataset.note)) {
        $("#regResults").textContent = "Edit changed. Test again.";
        if (s.stage === 3) {
          s.stage = 2;
          s.experiments.pop();
        }
      }
      if (t.dataset.note === "edit") {
        s.body = t.value;
        s.trace = "broken";
        s.step = 0;
        $("#" + prefix + "Results").textContent = "Edit changed. Test again.";
        if (s.id === 4) $("#preview").textContent = minority.preview(s.body);
      }
      for (const selector of ["#reconcile", "#" + prefix + "Status"]) {
        if ($(selector)) $(selector).textContent = "";
      }
      const finish = $('[data-action="' + prefix + 'Finish"]');
      if (finish)
        finish.textContent =
          s.id === 16 ? "Save conclusions" : "Complete investigation";
    }
    if (s.id === 2) {
      if (["fp", "fn", "percent"].includes(t.dataset.note)) {
        s.notes.checked = "no";
        const status = $("main [role=status]");
        if (status) status.textContent = "Counts changed. Check again.";
      }
      if (t.dataset.note === "edit") {
        s.body = t.value;
        s.trace = "broken";
        s.step = 0;
        $("#boundary").textContent = "Edit changed. Test again.";
      }
      if ($('[data-action="finish"]')) {
        $('[data-action="finish"]').textContent = "Complete investigation";
        feedback = "";
        $("main [data-action=finish] + p").textContent = "";
      }
    }
    if (!["guesses", "labels"].includes(t.dataset.note)) s.done = false;
  }
  if (t.id === "body") {
    s.body = t.value;
    s.done = false;
    s.step = 0;
    $("#results").textContent = "Edit changed. Run tests again.";
    $(".compare section:nth-child(2) pre").textContent = proposal();
  }
  persist();
});
document.addEventListener("change", async (e) => {
  if (e.target.matches("textarea, input[data-note]")) return;
  const t = e.target;
  pause();

  if (t.dataset.mark) {
    s.marks[+t.dataset.mark] = t.value;
    s.done = false;
    feedback = "";
  }
  if (t.id === "speed") db.speed = +t.value;
  if (t.id === "mode") return fresh(s.id, +t.value);
  if (t.id === "flightRead" && t.files.length) {
    const out = $("#auditRead");
    try {
      out.textContent = Object.entries(
        qualification.reopen(await t.files[0].text()),
      )
        .map(([k, v]) => k + "\n" + v)
        .join("\n\n");
    } catch {
      out.textContent = "Invalid flight audit. Progress retained.";
    }
    return;
  }
  if (t.id === "import" && t.files.length) {
    try {
      const data = read(await t.files[0].text());
      if (confirm("Replace local attempts with this backup?")) {
        db = data;
        s = db.current;
        trial = "";
        return go(s.page);
      }
    } catch {
      feedback = "Invalid backup. Local progress retained.";
    }
  }
  render();
  if (t.id === "speed") $("#speed").focus({ preventScroll: true });
  if (t.dataset.mark)
    document
      .querySelector('[data-mark="' + t.dataset.mark + '"]')
      .focus({ preventScroll: true });
});
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => ($("#save").textContent = "Offline cache unavailable"));

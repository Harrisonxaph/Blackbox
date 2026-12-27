import data from "./qualification.json" with { type: "json" };
import { playback } from "./playback.js";

const original = "alert = score > 70\nhit = alert or actual";
const fixed = "alert = score >= 70\nhit = alert and actual";
const incident =
  "Flight control reports four detected emergencies from three real distress calls. The crew also reports a silent beacon at the alert boundary.";
const policy =
  "Raise an alert at 70 points or higher. Count a hit only when an alert coincides with real distress. Scores are points, not probabilities.";
const evidence = [
  [
    "Receiver",
    "Signals A–D scored 70, 85, 45 and 91 points. A second receiver confirms the scores.",
  ],
  ["Crew log", "A, C and D were genuine emergencies. B was a drill."],
  [
    "Console",
    "Only B and D sounded. The display counted a hit on every signal.",
  ],
];
const fields = {
  observed: "Observations",
  analysis: "Python analysis",
  diagnosis: "Diagnosis",
  reason: "Repair rationale",
  limits: "Remaining limitations",
  recommend: "Recommendations",
};
const names = [
  "Python programming",
  "Mathematics and statistics",
  "AI engineering",
  "Debugging and investigation",
];
export function parse(body) {
  const m =
    /^alert *=(?![=]) *(?:score) *(>=|>|<=|<|==) *70 *\nhit *= *alert +(and|or|==) +actual *$/.exec(
      body,
    );
  if (!m)
    throw Error(
      "Keep two unindented assignments. Compare score with 70 using >, >=, <, <= or ==. Combine alert and actual using and, or or == with spaces.",
    );
  return (score, actual) => {
    if (
      !Number.isInteger(score) ||
      score < 0 ||
      score > 100 ||
      typeof actual !== "boolean"
    )
      throw Error("Use whole points 0–100 and a Boolean label.");
    const alert = {
      ">": score > 70,
      ">=": score >= 70,
      "<": score < 70,
      "<=": score <= 70,
      "==": score === 70,
    }[m[1]];
    return [
      alert,
      m[2] === "and"
        ? alert && actual
        : m[2] === "or"
          ? alert || actual
          : alert === actual,
    ];
  };
}
export function run(body, set = data.validation) {
  const f = parse(body),
    rows = set.rows.map((r) => f(...r));
  const hits = rows.filter((r) => r[1]).length,
    positives = set.rows.filter((r) => r[1]).length;
  return {
    rows,
    hits,
    positives,
    ok: JSON.stringify(rows) === JSON.stringify(set.fixed),
  };
}
const bool = (x) => (x ? "True" : "False");
function summary(body, set = data.validation) {
  const { rows, hits, positives, ok } = run(body, set);
  return (
    rows
      .map(
        ([alert, hit], i) =>
          set.rows[i][0] +
          " pts · actual " +
          bool(set.rows[i][1]) +
          "\nalert " +
          bool(alert) +
          " · hit " +
          bool(hit) +
          (hit !== set.fixed[i][1] || alert !== set.fixed[i][0]
            ? " · mismatch"
            : ""),
      )
      .join("\n") +
    "\nReported recall = " +
    hits +
    " / " +
    positives +
    " = " +
    (positives ? ((100 * hits) / positives).toFixed(1) + "%" : "undefined") +
    " · " +
    (ok ? "Passed" : "Failed")
  );
}
export function steps(c) {
  const body =
    c.trace === "proposal" ? c.body : c.trace === "fixed" ? fixed : original;
  const lines = body.split("\n"),
    history = [
      {
        line: 1,
        src: "hits = 0",
        info: "Start with no counted hits.",
        output: null,
      },
    ];
  let total = 0;
  for (const [score, actual] of data.validation.rows) {
    const [alert, hit] = parse(body)(score, actual);
    const add = (src, info) =>
      history.push({ line: history.length + 1, src, info, output: null });
    add(lines[0], score + " points → alert " + bool(alert));
    add(
      lines[1],
      "alert " +
        bool(alert) +
        " · actual " +
        bool(actual) +
        " → hit " +
        bool(hit),
    );
    add(
      "if hit: hits += 1",
      "Counter " + total + " → " + (total += Number(hit)),
    );
  }
  history.at(-1).output = total;
  return history;
}
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.replay = false;
  c.trials = [];
  c.locked = false;
}
const math = (c) => c.notes.count?.trim() === "2";
const single = (body, i) =>
  original
    .split("\n")
    .map((l, j) => (i === j ? body.split("\n")[i] : l))
    .join("\n");
const tested = (c) => c.tests.some((t) => t.body === c.body && t.ok);
const isolated = (c) =>
  [0, 1].every((i) =>
    c.trials.some((t) => t.line === i && t.body === single(c.body, i)),
  );
function missing(c) {
  if (c.mode === 3)
    return "Practice only. Start an assessed attempt to open the final set.";
  if (c.experiments.length < 2 || !c.notes.observed?.trim())
    return "Open two instruments and describe what you observed.";
  if (!math(c))
    return "Check the number of genuine emergencies that should trigger alerts.";
  if (!c.traced || !c.notes.analysis?.trim() || !c.notes.diagnosis?.trim())
    return "Finish the original trace and record your Python analysis and diagnosis.";
  if (!isolated(c) || !tested(c) || !c.notes.reason?.trim())
    return "Test each changed line alone, pass validation together and explain your repair.";
  return "";
}
const passed = (c) => c.locked && run(c.body, data.final).ok;
const complete = (c) =>
  passed(c) && ["limits", "recommend"].every((k) => c.notes[k]?.trim());
export const levels = (c) =>
  c.mode === 3
    ? [0, 0, 0, 0]
    : [
        tested(c) ? 4 : 0,
        math(c) ? 4 : 0,
        passed(c) ? 4 : 0,
        c.traced && isolated(c) ? 4 : 0,
      ];
const status = (c) =>
  c.mode === 3
    ? "Practice"
    : c.mode !== 2 || c.support || c.help
      ? "Supported"
      : c.replay
        ? "Repeat"
        : "Independent";
export function action(c, a) {
  if (a === "qaFinish") {
    c.done = complete(c);
    return c.done
      ? "Audit saved. Human review required."
      : passed(c)
        ? "Record limitations and recommendations."
        : "Final checks must pass for completion. You can export a failed audit.";
  }
  if (c.locked) return;
  const n = c.notes;
  if (/^instrument[012]$/.test(a)) {
    const id = a.at(-1);
    if (c.experiments.some((x) => x[0] === id)) return "Already recorded.";
    if (
      !n.theory?.trim() ||
      !n.other?.trim() ||
      n.theory.trim() === n.other.trim() ||
      !n.prediction?.trim()
    )
      return "Write two different hypotheses and predict the next observation.";
    if (!c.experiments.length) c.plan = [n.theory, n.other];
    c.experiments.push(id + n.prediction);
    n.prediction = "";
    return "Observation recorded.";
  }
  if (a === "qaMath")
    return math(c)
      ? "Count agrees."
      : "Compare each genuine call with the policy, including equality.";
  if (["solo0", "solo1", "validate"].includes(a)) {
    try {
      parse(c.body);
      if (a === "validate") {
        const ok = run(c.body).ok;
        c.tests.push({ body: c.body, ok, help: c.help });
        return ok
          ? "Validation passed. Review coverage before locking."
          : "Mismatch. Compare each alert and hit separately.";
      }
      const line = Number(a.at(-1)),
        body = single(c.body, line);
      if (body === original || !n.predict?.trim())
        return "Change this line and predict its effect first.";
      c.trials.push({ line, body, prediction: n.predict });
      n.predict = "";
      return "Single change logged.";
    } catch (e) {
      return e.message;
    }
  }
  if (a === "seal") {
    const reason = missing(c);
    if (reason) return reason;
    c.locked = true;
    c.assessment = status(c);
    return "Code locked. Final results available below.";
  }
}
export function restore(c) {
  const invalid = () => {
    throw Error("Invalid flight record");
  };
  if (
    typeof c.locked !== "boolean" ||
    typeof c.replay !== "boolean" ||
    c.body !== c.notes.edit ||
    !Array.isArray(c.trials) ||
    !Array.isArray(c.experiments) ||
    !Array.isArray(c.tests) ||
    (typeof c.traced !== "boolean" && c.traced !== undefined)
  )
    invalid();
  if (
    c.experiments.length &&
    (!Array.isArray(c.plan) ||
      c.plan.length !== 2 ||
      c.plan.some((x) => typeof x !== "string" || !x.trim()) ||
      c.plan[0].trim() === c.plan[1].trim())
  )
    invalid();
  if (
    c.experiments.some(
      (x) =>
        typeof x !== "string" ||
        !/^\d/.test(x) ||
        !evidence[x[0]] ||
        !x.slice(1).trim(),
    ) ||
    new Set(c.experiments.map((x) => x[0])).size !== c.experiments.length
  )
    invalid();
  for (const t of c.trials) {
    if (
      ![0, 1].includes(t.line) ||
      typeof t.prediction !== "string" ||
      !t.prediction.trim() ||
      t.body === original ||
      single(t.body, t.line) !== t.body
    )
      invalid();
    parse(t.body);
  }
  for (const t of c.tests) t.ok = run(t.body).ok;
  if (c.step >= steps(c).length) invalid();
  if (c.locked && (missing(c) || c.assessment !== status(c))) invalid();
  c.done = !!c.done && complete(c);
}
function log(c) {
  return c.experiments
    .map(
      (x) => "Prediction · " + x.slice(1) + "\n" + evidence[x[0]].join(" · "),
    )
    .join("\n\n");
}
function trials(c) {
  return c.trials
    .map(
      (t) =>
        "Line " +
        (t.line + 1) +
        " · " +
        t.prediction +
        "\n" +
        t.body +
        "\n" +
        summary(t.body),
    )
    .join("\n\n");
}
export function report(c) {
  if (!c.locked) throw Error("Lock first");
  return {
    "Reported problem": incident + " " + policy,
    Assessment:
      c.assessment +
      " · " +
      c.help +
      " hints · " +
      (c.done ? "Completed" : "Open") +
      " · reasoning and transfer require human review",
    Hypotheses: c.plan.join("\n"),
    Evidence: log(c),
    Observations: c.notes.observed,
    "Python analysis":
      original + "\n" + summary(original) + "\n" + c.notes.analysis,
    Diagnosis: c.notes.diagnosis,
    Experiments: trials(c),
    Repairs: c.body + "\n" + c.notes.reason,
    Validation: c.tests
      .map((t) => t.body + "\n" + summary(t.body))
      .join("\n\n"),
    "Verification results":
      "Locked final · " +
      (passed(c) ? "Passed" : "Failed · hold release") +
      "\nBefore\n" +
      summary(original, data.final) +
      "\nAfter\n" +
      summary(c.body, data.final),
    "Remaining limitations": c.notes.limits || "Pending",
    Recommendations: c.notes.recommend || "Pending",
    "Evidence by competency": names
      .map(
        (name, i) =>
          name +
          " · " +
          levels(c)[i] +
          "/7 · " +
          [
            "current validation",
            "hand count " + c.notes.count,
            "locked evaluation",
            "trace and isolated changes",
          ][i],
      )
      .join("\n"),
    Method:
      "Synthetic fixed manifests v1. Local JavaScript checked against CPython. Recall = counted hits / actual distress calls. Small samples cannot establish flight safety.",
  };
}
export function file(c) {
  return JSON.stringify(
    { format: "blackbox-flight-v1", audit: report(c), attempt: c },
    null,
    2,
  );
}
export function reopen(raw) {
  const { format, audit, attempt: c } = JSON.parse(raw);
  if (
    format !== "blackbox-flight-v1" ||
    c.id !== 16 ||
    ![0, 1, 2].includes(c.mode) ||
    ![0, 1, 2, 3, 4].includes(c.help) ||
    typeof c.body !== "string" ||
    Object.values(c.notes).some((x) => typeof x !== "string")
  )
    throw Error("Invalid audit");
  restore(c);
  const result = report(c);
  if (JSON.stringify(result) !== JSON.stringify(audit))
    throw Error("Results disagree");
  return result;
}
const show = (r, code) =>
  Object.entries(r)
    .map(([k, v]) => "<h3>" + k + "</h3>" + code(v))
    .join("");
export function review(c, esc, code) {
  return c.locked
    ? show(report(c), code)
    : "<p>" +
        status(c) +
        " · final sealed</p>" +
        code(log(c)) +
        code(trials(c));
}
export function library(btn) {
  return (
    '<section><div class="tag">M15 / FINAL QUALIFICATION</div><h2>Last Signal</h2><p>Audit a distress beacon. Starting archives your current work. One final evaluation per attempt.</p>' +
    btn("signal", "Start Last Signal", "primary") +
    "</section>"
  );
}
const guide = `<h2>Read a flight record</h2><p>A score is a whole number. A Boolean answers a yes or no question. True means yes. Each signal has an independent crew label called actual.</p>
<pre>score = 8
bright = score > 5
near = False
visible = bright and near</pre>
<p>First = stores 8 under score. Next &gt; asks whether 8 exceeds 5, so bright becomes True. At exactly 5 it would be False. &gt;= includes equality. The third line sets near to False. Without it the last line would use an undefined name.</p><p>Finally and needs two True values. Here visible is False. Changing and to or needs just one True and gives True. == asks whether both values agree, even when both are False.</p>
<h3>Count each real detection once</h3><pre>hits = 0
if visible: hits += 1
recall = hits / 3</pre>
<p>Start at zero. The colon introduces the action to take if visible is True. += 1 adds one. Otherwise the counter stays unchanged. Repeat the check for every record, keeping the counter. Resetting inside the loop loses earlier hits.</p>
<p>Illustration · ✓ ✓ × · two detected, one missed. Recall = hits ÷ genuine events = 2 / 3 ≈ 66.7%. Division gives a decimal share, multiplied by 100 for percent. With no genuine events recall is undefined. False alerts need a separate check. An impossible share above 100% signals a counting error.</p>`;
export function page(c, { btn, link, next, code, note, feedback, esc, ...ui }) {
  const msg = '<p role="status">' + esc(feedback) + "</p>";
  const frozen = c.locked;
  const input = (key, label) =>
    frozen
      ? "<h3>" + label + "</h3>" + code(c.notes[key] || "")
      : note(key, label);
  switch (c.page) {
    case "Desk":
      return `<article class="hero signal"><div class="tag">CASE 017 / FINAL QUALIFICATION</div><h1>Last Signal</h1><p>${incident}</p><div class="actions">${next(frozen ? "Model" : c.mode === 0 ? "Start" : "Evidence", frozen ? "Review flight audit" : "Begin audit")}</div></article>
 <section><h2>Mission contract</h2><p>${policy}</p><p>Investigate the validation flight. Predict, trace and isolate two changes. Lock one candidate for a separate flight and write your audit. Allow two 10–20 minute sessions. Work saves locally.</p><p>Synthetic signals · deterministic browser calculations checked against recorded Python. Hints and foundations count as support. Transfer needs human review.</p>${link("Start", "Review foundations")}</section>`;
    case "Knowledge":
    case "Start":
      return (
        "<section>" +
        guide +
        next("Evidence", "Inspect the flight") +
        "</section>"
      );
    case "Evidence":
      return `<section><h2>Flight 01 · validation</h2><p>${incident} ${policy}</p>
 ${c.plan ? code(c.plan.join("\n")) : note("theory", "What could explain the report?") + note("other", "Give a competing hypothesis.")}
 ${!frozen && c.experiments.length < 3 ? note("prediction", "Predict what your next instrument will show.") + '<div class="actions">' + evidence.map(([label], i) => (c.experiments.some((x) => Number(x[0]) === i) ? "" : btn("instrument" + i, label))).join("") + "</div>" : ""}
 ${code(log(c))}${input("observed", "Which observations distinguish your hypotheses?")}
 ${input("count", "By hand, how many genuine calls should trigger an alert? Use the receiver and crew records.")}${frozen ? "" : btn("qaMath", "Check count")}${msg}${next("Debugger", "Trace the counter")}</section>`;
    case "Debugger":
      return `<section><h2>Replay A through D</h2><p>Local interpreter · each group compares one score, checks the label and updates the hit count. Step to the end of the original. ${policy}</p>
 ${playback(c, { btn, esc, ...ui }, steps(c), "")}
 ${input("analysis", "Trace one signal. Which Python values change and why?")}${input("diagnosis", "Diagnose both faults. Which affects the alert itself?")}${next("Repair", "Test a repair")}</section>`;
    case "Repair":
      return `<section><h2>Candidate flight software</h2><p>${policy}</p>${code(original)}
 ${input("edit", "Your two Python lines")}<p>Compare score with 70 using &gt;, &gt;=, &lt;, &lt;= or ==. Combine alert and actual using and, or or == with spaces. The interpreter supports only these assignments.</p>
 ${frozen ? "" : note("predict", "Predict one change with the other line reset to its original.") + '<div class="actions">' + btn("solo0", "Try line 1") + btn("solo1", "Try line 2") + btn("validate", "Validate both", "primary") + btn("inspect", "Trace edit") + "</div>"}
 ${msg}<div id="qaResults">${c.tests.at(-1)?.body === c.body ? code(summary(c.body)) : ""}</div>
 <p>Each row compares both outputs with Python. Reported recall divides counted hits by genuine calls. Passing these four rows leaves other combinations untested.</p>
 ${c.trials.length ? "<h3>Isolated runs</h3>" + code(trials(c)) : ""}
 ${input("reason", "Explain the repair and what validation might miss.")}
 ${!frozen && c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${["Check the equality boundary.", "Trace a drill with an alert.", "Which operation requires two True inputs?", fixed].slice(0, c.help).map(code).join("")}
 ${next("Model", "Review for final flight")}</section>`;
    case "Model":
      return frozen
        ? `<section><div class="tag">FLIGHT 02 / LOCKED</div><h2>${passed(c) ? "Final checks passed" : "Final checks failed · hold release"}</h2><p>The evaluated code is frozen. Restart from Settings for a repeat. Review false alarms and misses even if the implementation passes.</p><p>Each row shows the score and crew label followed by the two program outputs. Mismatch means an output differs from recorded Python. Recall divides counted hits by genuine calls. A false alarm can follow the policy and still need attention.</p>${code(report(c)["Verification results"])}<details><summary>Full audit and competency evidence</summary>${show(report(c), code)}</details>
 ${note("limits", "What remains uncertain?")}${note("recommend", "Recommend release or rollback and the next test.")}
 <div class="actions">${btn("qaFinish", c.done ? "Completed" : "Save conclusions", "primary")}${btn("flightExport", "Export audit JSON")}</div><p id="qaStatus" role="status">${esc(feedback)}</p><p>Export includes your notes and attempt. Reopen in Settings. Share only after reviewing personal details.</p></section>`
        : `<section><h2>Final flight · sealed</h2>${code(c.body)}<p>${esc(missing(c) || "Ready for an independent flight.")}</p><p>Locking freezes your evidence and code for this attempt, even if the final checks fail. The second manifest stays out of validation. Review your work before committing.</p>${link("Repair", "Review repair")} ${btn("seal", "Lock and evaluate once", "primary")}${msg}</section>`;
  }
}

import data from "./investigator.json" with { type: "json" };
import { playback } from "./playback.js";
const cases = {
  14: {
    key: "snow",
    title: "Whiteout",
    tag: "015 / GLACIER STATION",
    report:
      "The landing assistant cleared a pad that the survey crew closed. Was the sensor wrong, or did the software misread it?",
    policy:
      "Warn when snow reaches at least 30 cm. The sensor reports whole millimetres. Keep its readings fixed.",
    old: "height = mm / 100\nwarn = height > 30",
    fixed: "height = mm / 10\nwarn = height >= 30",
    tools: [
      [
        "Sensor feed",
        "Pads A, B and C report 280, 300 and 450 mm. The independent ruler agrees with all three.",
      ],
      [
        "Decision log",
        "The assistant cleared all three pads. Inspectors cleared only A. There were no missing reports.",
      ],
      [
        "Unit contract",
        "The adapter must output centimetres before applying the closure rule. Ten millimetres make one centimetre.",
      ],
      [
        "Version history",
        "The sensor firmware stayed at S4. Both software lines were edited during a migration. This does not identify which edits matter.",
      ],
    ],
    math: "What height in cm should pad C reach in the adapter?",
    answer: 45,
    hints: [
      "Compare the sensor unit with the policy unit.",
      "Check pad B separately from C.",
      "Use ten millimetres per centimetre and include the threshold itself.",
    ],
  },
  15: {
    key: "game",
    title: "Overtime",
    tag: "016 / ARENA CLOCK",
    report:
      "A tournament dashboard claims a typical miss of 1.5 minutes. The match referee thinks the forecasts were much further off.",
    policy:
      "Report the mean absolute error in minutes for completed matches only. With no completed match, report None.",
    old: "penalty = error\nmetric = total / count if count else None",
    fixed: "penalty = abs(error)\nmetric = total / known if known else None",
    tools: [
      [
        "Match ledger",
        "Predicted minutes were 13, 7, 12 and 16. Actual minutes were 10, 10, pending and 10. Error means predicted minus actual.",
      ],
      [
        "Label coverage",
        "Four forecasts arrived. Three matches finished. The third result is pending. A pending match contributes no penalty yet.",
      ],
      [
        "Score breakdown",
        "The evaluator added 3, −3 and 6. It reported 1.5 minutes.",
      ],
      [
        "Model versions",
        "The same model issued all four forecasts. The dashboard was rewritten after the matches started.",
      ],
    ],
    math: "What mean absolute error should the dashboard show in minutes?",
    answer: 4,
    hints: [
      "Compare equal misses in opposite directions.",
      "Which matches could contribute to the numerator?",
      "Take each magnitude, then divide by the completed count and guard that same count.",
    ],
  },
};
const tools = ["probe0", "probe1", "probe2", "probe3"];
const text = (c, k) => c.notes[k]?.trim();
const fmt = (x) =>
  x === null
    ? "None"
    : typeof x === "boolean"
      ? x
        ? "True"
        : "False"
      : String(x);
const assistance = (c) => c.mode !== 2 || c.help > 0 || !!c.support;
export function library(btn) {
  return `<section><div class="tag">M14 / INDEPENDENT INVESTIGATOR</div><h2>Choose an incident</h2><p>Each opens a fresh independent attempt and archives current work. Select your tools and design your own verification. Hints and refreshers remain available.</p>${[14, 15].map((id) => `<h3>${cases[id].title}</h3><p>${cases[id].report}</p>${btn(cases[id].key, "Start " + cases[id].title, "primary")}`).join("")}</section>`;
}
export function parse(body, id) {
  const lines = body.split("\n").map((l) => l.trim());
  if (lines.length !== 2)
    throw Error("Keep two assignment lines, one for each stage.");
  if (id === 14) {
    const a = /^height\s*=\s*mm\s*\/\s*(1|10|100)$/.exec(lines[0]);
    const b = /^warn\s*=\s*height\s*(>=|>|==|<=|<)\s*30$/.exec(lines[1]);
    if (!a || !b)
      throw Error(
        "Divide mm by 1, 10 or 100. Compare height with 30 using a Python comparison.",
      );
    return (mm) => {
      if (!Number.isInteger(mm) || mm < 0 || mm > 10000)
        throw Error("Use a whole reading from 0 to 10000 mm.");
      const h = mm / Number(a[1]);
      return [
        h,
        {
          ">": h > 30,
          ">=": h >= 30,
          "<": h < 30,
          "<=": h <= 30,
          "==": h === 30,
        }[b[1]],
      ];
    };
  }
  const a = /^penalty\s*=\s*(error|abs\(\s*error\s*\)|error\s*\*\*\s*2)$/.exec(
    lines[0],
  );
  const b =
    /^metric\s*=\s*total\s*\/\s*(count|known)\s+if\s+(count|known)\s+else\s+None$/.exec(
      lines[1],
    );
  if (!a || !b)
    throw Error(
      "Assign penalty from error, abs(error) or error ** 2. Keep the conditional division using count or known in each count position.",
    );
  return (errors) => {
    if (
      !Array.isArray(errors) ||
      !errors.length ||
      errors.some(
        (e) => e !== null && (!Number.isInteger(e) || Math.abs(e) > 1000),
      )
    )
      throw Error(
        "Supply whole errors between −1000 and 1000 or a missing label.",
      );
    const terms = errors
      .filter((e) => e !== null)
      .map((e) =>
        a[1] === "error" ? e : a[1].startsWith("abs") ? Math.abs(e) : e ** 2,
      );
    const sizes = { count: errors.length, known: terms.length };
    if (!sizes[b[2]]) return [terms, null];
    if (!sizes[b[1]])
      throw Error("ZeroDivisionError · try a batch with no completed matches.");
    return [terms, terms.reduce((x, y) => x + y, 0) / sizes[b[1]]];
  };
}
function sample(id, body) {
  const key = cases[id].key,
    run = parse(body, id);
  return data[key].slice(0, id === 14 ? 3 : 1).map(run);
}
function describe(id, body) {
  const values = sample(id, body);
  return id === 14
    ? values
        .map(
          ([h, w], i) =>
            "ABC"[i] + " · " + h + " cm · " + (w ? "warn" : "clear"),
        )
        .join("\n")
    : "Penalties [" +
        values[0][0].join(", ") +
        "]\nReported minutes · " +
        fmt(values[0][1]);
}
export function verify(id, body) {
  const key = cases[id].key,
    run = parse(body, id);
  return data[key].map(
    (x, i) =>
      JSON.stringify(run(x)) === JSON.stringify(data.controls["11"][key][i]),
  );
}
function passed(c) {
  const last = c.tests.at(-1);
  return (
    last?.body === c.body && last.ok && verify(c.id, c.body).every(Boolean)
  );
}
function own(c) {
  const value = text(c, "custom"),
    answer = text(c, "expected");
  if (!value || !answer || !/^[-]?\d+$/.test(value))
    throw Error("Enter a new whole-number input and your expected answer.");
  const n = Number(value);
  if (c.id === 14) {
    if (data.snow.includes(n) || !["True", "False"].includes(answer))
      throw Error(
        "Use a new reading and predict True or False with a capital letter.",
      );
    return (
      parse(c.body, c.id)(n)[1] === (answer === "True") &&
      (answer === "True") === n >= 300
    );
  }
  if (n >= 0 || !Number.isFinite(Number(answer)))
    throw Error("Use a negative error and predict a numeric result.");
  return (
    parse(c.body, c.id)([n, null, 2])[1] === Number(answer) &&
    Number(answer) === (Math.abs(n) + 2) / 2
  );
}
function actual(id, body, input) {
  const run = parse(body, id),
    n = Number(input);
  return fmt(run(id === 14 ? n : [n, null, 2])[1]);
}
function checked(c) {
  return (
    c.checks.some(
      (x) =>
        x.body === c.body &&
        x.input === c.notes.custom &&
        x.expected === c.notes.expected &&
        x.ok,
    ) && own(c)
  );
}
function isolated(c, j) {
  const lines = cases[c.id].old.split("\n");
  lines[j] = c.body.split("\n")[j];
  return lines.join("\n");
}
const compared = (c) =>
  [0, 1].every((j) =>
    c.trials.some((t) => t.line === j && t.body === isolated(c, j)),
  );
const math = (c) => Number(c.notes.answer) === cases[c.id].answer;
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!c.plan || c.experiments.length < 2)
    return "Select two evidence tools with a recorded prediction for each.";
  if (!math(c) || !text(c, "observed"))
    return "Review the hand calculation and evidence notes.";
  if (!c.traced || !text(c, "diagnosis"))
    return "Trace the original to the end and diagnose both faults.";
  if (!passed(c)) return "Pass the regression checks with your current code.";
  if (!compared(c))
    return "Run each line of your current repair separately against the original.";
  if (!checked(c)) return "Verify a new example with your own expected result.";
  if (!text(c, "explanation"))
    return "Record your reasoning and what remains uncertain.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  math(c) ? 4 : 0,
  passed(c) && compared(c) ? 4 : 0,
  c.traced && checked(c) && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = cases[c.id].old;
  c.trials = [];
  c.checks = [];
  c.plan = null;
  c.replay = false;
}
function instrument(c, i) {
  if (c.experiments.some((x) => x[0] === String(i)))
    return "This evidence is already recorded.";
  if (
    !text(c, "theory") ||
    !text(c, "alternative") ||
    text(c, "theory") === text(c, "alternative")
  )
    return "Record two different hypotheses before collecting evidence.";
  if (!text(c, "forecast"))
    return "Predict an observation before opening a tool.";
  if (!c.plan) c.plan = [text(c, "theory"), text(c, "alternative")];
  c.experiments.push(String(i) + text(c, "forecast"));
  c.notes.forecast = "";
  return "";
}
export function action(c, a) {
  if (tools.includes(a)) return instrument(c, tools.indexOf(a));
  if (a === "invMath")
    return math(c)
      ? "✓ Calculation agrees."
      : "Check the units and which values belong in this calculation.";
  if (a === "one0" || a === "one1") {
    const line = Number(a.at(-1)),
      body = isolated(c, line);
    if (!text(c, "trial")) return "Predict the effect of this change first.";
    if (body === cases[c.id].old) return "Edit the selected line first.";
    try {
      parse(body, c.id);
      c.trials.push({ line, body, prediction: text(c, "trial"), help: c.help });
      c.notes.trial = "";
      return "Logged line " + (line + 1);
    } catch (e) {
      return e.message;
    }
  }
  if (a === "invTests") {
    let ok = false;
    try {
      ok = verify(c.id, c.body).every(Boolean);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "ownTest") {
    try {
      const ok = own(c);
      c.checks.push({
        body: c.body,
        input: c.notes.custom,
        expected: c.notes.expected,
        ok,
        help: c.help,
      });
      c.done = false;
      return ok
        ? "✓ Your check agrees with the rule and the edit."
        : "Your prediction, program and contract do not all agree. Trace this input by hand.";
    } catch (e) {
      return e.message;
    }
  }
  if (a === "invFinish") {
    const reason = remaining(c);
    c.done = !reason;
    return reason || "✓ Investigation saved. Reasoning awaits human review.";
  }
}
export function restore(c) {
  if (
    typeof c.replay !== "boolean" ||
    c.body !== c.notes.edit ||
    !Array.isArray(c.trials) ||
    !Array.isArray(c.checks) ||
    c.step >= steps(c).length ||
    (c.plan !== null &&
      (!Array.isArray(c.plan) ||
        c.plan.length !== 2 ||
        c.plan.some((x) => typeof x !== "string" || !x.trim()) ||
        c.plan[0] === c.plan[1])) ||
    !!c.plan !== !!c.experiments.length ||
    c.experiments.some((x) => !/^[0-3]/.test(x) || !x.slice(1).trim()) ||
    new Set(c.experiments.map((x) => x[0])).size !== c.experiments.length
  )
    throw Error("Invalid investigation history.");
  for (const t of c.trials) {
    if (
      ![0, 1].includes(t.line) ||
      typeof t.prediction !== "string" ||
      !t.prediction.trim() ||
      t.body === cases[c.id].old ||
      t.body !== isolated({ ...c, body: t.body }, t.line)
    )
      throw Error("Invalid controlled trial.");
    parse(t.body, c.id);
  }
  for (const x of c.checks) {
    if (
      typeof x.input !== "string" ||
      typeof x.expected !== "string" ||
      x.ok !==
        own({
          ...c,
          body: x.body,
          notes: { custom: x.input, expected: x.expected },
        })
    )
      throw Error("Invalid independent check.");
  }
  for (const t of c.tests) {
    let ok = false;
    try {
      ok = verify(c.id, t.body).every(Boolean);
    } catch {}
    if (ok !== t.ok) throw Error("Invalid regression record.");
  }
  c.done = c.done && !remaining(c);
}
export function steps(c) {
  const cfg = cases[c.id],
    body =
      c.trace === "proposal"
        ? c.body
        : c.trace === "fixed"
          ? cfg.fixed
          : cfg.old;
  const [a, b] = body.split("\n");
  const run = parse(body, c.id);
  const trace = [];
  if (c.id === 14) {
    for (const mm of data.snow.slice(0, 3)) {
      const [height, warn] = run(mm);
      trace.push(
        ["mm = " + mm, "Sensor · integer · " + mm],
        [a, "height · float · " + height],
        [b, "warn · Boolean · " + fmt(warn)],
        ["print(warn)", "Output · " + fmt(warn)],
      );
    }
  } else {
    const [terms, result] = run(data.game[0]);
    trace.push(
      ["count = 4", "All four forecasts"],
      ["known = 3", "Three finished matches"],
      ["total = 0", "Start the accumulator at zero"],
    );
    let total = 0;
    terms.forEach((v, i) => {
      const e = [3, -3, 6][i];
      trace.push(
        ["error = " + e, "Completed match · error " + e],
        [a, "penalty · " + v],
        ["total += penalty", "total · " + total + " → " + (total += v)],
      );
    });
    trace.push(
      [b, "metric · " + fmt(result)],
      ["print(metric)", "Output · " + fmt(result)],
    );
  }
  return trace.map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === trace.length - 1 ? info : null,
  }));
}
function log(c, esc, code) {
  const cfg = cases[c.id];
  return (
    (c.plan
      ? "<h3>Original hypotheses</h3>" +
        c.plan.map((x) => "<p>" + esc(x) + "</p>").join("")
      : "") +
    c.experiments
      .map((x) => {
        const [name, result] = cfg.tools[Number(x[0])];
        return `<h3>${name}</h3><p>Prediction · ${esc(x.slice(1))}</p><p>Observed · ${result}</p>`;
      })
      .join("") +
    c.trials
      .map(
        (t) =>
          `<h3>Line ${t.line + 1} alone</h3><p>${esc(t.prediction)}</p>${code(t.body)}${code(describe(c.id, t.body))}`,
      )
      .join("") +
    c.checks
      .map(
        (t) =>
          `<p>New input ${esc(t.input)} · expected ${esc(t.expected)} · observed ${actual(c.id, t.body, t.input)} · ${t.ok ? "passed" : "revise"}</p>${code(t.body)}`,
      )
      .join("")
  );
}
export function review(c, esc, code) {
  const label =
    c.mode === 3
      ? "Practice"
      : assistance(c)
        ? "Supported attempt"
        : "Independent attempt";
  return `<p>${label} · ${c.done && !assistance(c) ? (c.replay ? "Repeat attempt awaiting review" : "Transfer awaiting human review") : "No transfer credit awarded"}</p><details><summary>Investigation record</summary>${log(c, esc, code)}</details>`;
}
function refresher(c, { code, next }) {
  return `<section><h2>Design a useful investigation</h2><p>Write two possible explanations. Predict an observation that would distinguish them. Choose a tool, inspect the result and change one instruction at a time. A fault can hide another fault. Keep the original as your control.</p>
 ${
   c.id === 14
     ? `<h3>A warehouse example</h3>${code("grams = 2000\nkg = grams / 1000\nheavy = kg >= 2\nprint(heavy)")}
 <p>Assign a mass to grams. Divide by the number of grams in one kilogram. The slash returns 2.0. Compare with the limit using greater than or equal to. The printed Boolean is True. Changing the divisor changes the unit. Removing equality excludes exactly two kilograms.</p>`
     : `<h3>A bus timetable example</h3>${code("errors = [-2, 4]\ntotal = 0\nfor error in errors:\n    total += abs(error)\nknown = len(errors)\nmean = total / known if known else None")}
 <p>Brackets hold two signed misses in minutes. Start a counter at zero. The colon introduces the indented instruction repeated for each miss. abs removes the sign and += adds the size to the running total. len counts two available values. Divide six by two to get three. If the count is zero the expression returns None instead of dividing. Squaring would measure something different.</p>`
 }
 <p>For a regression test, choose a new input, calculate the expected output independently and compare it with the edited code. Passing a small set cannot establish performance in future conditions.</p>${next("Evidence", "Choose a tool")}</section>`;
}
function evidence(c, { note, btn, code, esc, next, feedback }) {
  const cfg = cases[c.id];
  return `<section><h2>Plan the investigation</h2><p>${cfg.policy}</p>
 ${c.plan ? "<p>Your initial hypotheses are saved in the record below.</p>" : note("theory", "First hypothesis") + note("alternative", "Alternative explanation")}
 ${c.experiments.length < 4 ? note("forecast", "What do you expect your next tool to show, and why?") : ""}
 <div class="actions">${cfg.tools.map(([name], i) => (c.experiments.some((x) => x[0] === String(i)) ? "" : btn(tools[i], name))).join("")}</div>
 <p id="invStatus" role="status">${feedback.startsWith("✓") || feedback.startsWith("Check") ? "" : feedback}</p><p>Select at least two tools. Opening one saves your prediction.</p>
 ${log({ ...c, trials: [], checks: [] }, esc, code)}</section>
 <section><h2>Interpret your evidence</h2>${note("answer", cfg.math)}${btn("invMath", "Check calculation")}<p id="reconcile" role="status">${feedback.startsWith("✓") || feedback.startsWith("Check") ? feedback : ""}</p>
 ${note("observed", "Which observation supports or weakens each hypothesis?")}${next("Debugger", "Trace the original")}</section>`;
}
function results(c, code) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.id, c.body);
    return `<h3>${passed(c) ? "✓ Regression checks passed" : "Review failing checks"}</h3>
 ${tests.map((ok, i) => "<p>" + (ok ? "✓ Pass" : "× Fail") + " · " + (c.id === 14 ? data.snow[i] + " mm" : JSON.stringify(data.game[i]).replaceAll("null", "None")) + "</p>").join("")}
 <h3>Combined edit</h3>${code(describe(c.id, c.body))}
 <p>Checks compare both intermediate values and final outputs with recorded Python. These synthetic probes cannot guarantee future performance.</p>`;
  } catch (e) {
    return e.message;
  }
}
function workshop(c, { note, btn, code, esc, next, feedback }) {
  const cfg = cases[c.id];
  return `<section><h2>Separate the faults</h2><p>${cfg.policy}</p>
 <p>${c.id === 14 ? "The local interpreter accepts height from mm divided by 1, 10 or 100. Assign warn by comparing height to 30." : "For each completed match assign penalty using error, abs(error) or error ** 2. The loop sums these into total. Assign metric using a conditional division with count (all) or known (completed) in each count position."}</p>
 <div class="compare"><section>Original${code(cfg.old)}</section><section>${note("edit", "Your two Python lines")}</section></div>
 ${note("trial", "Predict the effect of replacing just one line before running it.")}
 <p>Each experiment takes one line from your edit and the other from the original. Log each final change separately.</p>
 <div class="actions">${btn("one0", "Try line 1 alone")}${btn("one1", "Try line 2 alone")}${btn("inspect", "Trace edit")}</div>
 <p id="reconcile" role="status">${feedback}</p>
 ${c.trials.map((t) => `<details><summary>Line ${t.line + 1} · ${esc(t.prediction)}</summary>${code(t.body)}${code(describe(c.id, t.body))}</details>`).join("")}
 ${c.trials.length ? "<h3>Latest isolated result</h3>" + code(describe(c.id, c.trials.at(-1).body)) : ""}
 <div class="actions">${btn("invTests", "Run regression checks", "primary")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${cfg.hints
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(cfg.fixed) : ""}
 <div id="invResults" role="status">${results(c, code)}</div>${next("Model", "Design your own check")}</section>`;
}
function verifyPage(c, { note, btn, link, feedback, esc, code }) {
  return `<section><h2>Independent verification</h2><p>${c.id === 14 ? "Choose another whole reading up to 10000 mm. Predict True for a warning or False for clearance. Choose a value outside the regression examples." : "Choose a negative whole error down to −1000. Your batch is [your error, None, 2]. Predict the mean absolute error in minutes."}</p>
 ${note("custom", c.id === 14 ? "New reading in mm" : "Signed error in minutes")}${note("expected", "Your expected result")}${btn("ownTest", "Test my example", "primary")}
 <p id="reconcile" role="status">${feedback.startsWith("✓ Investigation") ? "" : feedback}</p>
 <details><summary>Review your investigation</summary>${log(c, esc, code)}</details>
 ${note("explanation", "Explain each fault, the separate experiments and the combined repair. What remains uncertain?")}
 ${c.mode === 3 ? "Practice only" : btn("invFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}
 <p id="invStatus" role="status">${feedback.startsWith("✓ Investigation") ? feedback : ""}</p>${link("Repair", "Review edits")}</section>`;
}
export function page(c, ui) {
  const cfg = cases[c.id];
  switch (c.page) {
    case "Desk":
      return `<article class="hero ${cfg.key}"><div class="tag">CASE ${cfg.tag}</div><h1>${cfg.title}</h1><p>${cfg.report}</p><div class="actions">${ui.next(c.mode === 0 ? "Start" : "Evidence", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Investigator brief</h2><p>${cfg.policy}</p><p>Choose two evidence tools, record predictions, trace the script and isolate both faults. Test the combined repair on your own example. Your notes require human review.</p><p>Synthetic records · local JavaScript calculations checked against Python.</p>${ui.link("Start", "Review foundations")}</section>`;
    case "Start":
    case "Knowledge":
      return refresher(c, ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger":
      return `<section><h2>Trace the incident</h2><p>${cfg.policy} This browser replay expands the repeated operations in execution order. Select a step to pause after it runs. ${c.id === 15 ? "Pending matches are skipped. += adds each penalty to the running total." : ""}</p>
 ${playback(c, ui, steps(c), "")}
 ${ui.note("diagnosis", "Identify the two faults and where each affects the result.")}${ui.next("Repair", "Run controlled experiments")}</section>`;
    case "Repair":
      return workshop(c, ui);
    case "Model":
      return verifyPage(c, ui);
  }
}

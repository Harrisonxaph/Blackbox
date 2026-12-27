import data from "./regression.json" with { type: "json" };
import { playback } from "./playback.js";
const { scores, labels, builds, threshold, tolerance } = data;
Object.freeze(scores);
Object.freeze(labels);
const original = "return score > 70",
  reference = "return score >= 70";
const starter =
  "@pytest.fixture\ndef edge():\n    return 71\n\ndef test_edge(edge):\n    assert keep(edge) == True";
const fixture = starter.replace("71", "70");
const names = [
  "1.1 candidate",
  "1.0 restored",
  "1.0 verified",
  "1.1.1 promoted",
];
export function parse(body) {
  const m =
    /^return[ \t]+score[ \t]*(>=|>|==|<=|<)[ \t]*(0|[1-9]\d?|100)[ \t]*$/.exec(
      body,
    );
  if (!m)
    throw Error(
      "Use one return line starting with score, a comparison and a whole number from 0 to 100. Indentation is supplied.",
    );
  const n = Number(m[2]);
  return (x) =>
    ({ ">": x > n, ">=": x >= n, "==": x === n, "<": x < n, "<=": x <= n })[
      m[1]
    ];
}
export function readSpec(src) {
  const lines = src.split("\n").filter((l) => l.trim());
  if (
    lines.length !== 5 ||
    lines[0].trimEnd() !== "@pytest.fixture" ||
    !/^def edge\(\): *$/.test(lines[1]) ||
    !/^def test_edge\(edge\): *$/.test(lines[3])
  )
    throw Error(
      "Keep the decorator and both function headers. Include the edge parameter and both colons.",
    );
  const ret = /^    return +(0|[1-9]\d?|100) *$/.exec(lines[2]);
  const check = /^    assert +keep\(edge\) *== *(True|False) *$/.exec(lines[4]);
  if (!ret || !check)
    throw Error(
      "Indent each body four spaces. Return a whole score and assert keep(edge) == True or False.",
    );
  return { score: Number(ret[1]), expected: check[1] === "True" };
}
export function evaluate(body, spec) {
  const keep = parse(body),
    { score, expected } = readSpec(spec);
  const guesses = scores.map((x) => Number(keep(x)));
  const correct = guesses.filter((g, i) => g === labels[i]).length;
  const percent = (100 * correct) / scores.length;
  const red = parse(original)(score) !== expected;
  const green = keep(score) === expected;
  const contract = Array.from({ length: 101 }, (_, i) => i).every(
    (i) => keep(i) === i >= threshold,
  );
  const ok =
    red &&
    green &&
    score === threshold &&
    expected &&
    contract &&
    builds[0].percent - percent <= tolerance;
  return { red, green, contract, correct, percent, ok };
}
function passed(c) {
  const last = c.tests.at(-1);
  return (
    last?.body === c.body &&
    last.spec === c.notes.spec &&
    last.ok &&
    evaluate(c.body, c.notes.spec).ok
  );
}
const expectedComparison = [
  builds[0].percent,
  builds[1].percent,
  builds[0].percent - builds[1].percent,
];
const math = (c) =>
  ["old", "new", "drop"].every(
    (key, i) => Number(c.notes[key]) === expectedComparison[i],
  );
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!math(c) || !c.notes.prediction?.trim())
    return "Complete the three calculations and predict the outcome in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to the assertion and explain the fault.";
  if (!passed(c)) return "Verify the current fixture, assertion and patch.";
  if (c.stage !== 3)
    return "Restore 1.0, verify the restored release and promote the tested patch.";
  if (!c.notes.explanation?.trim())
    return "Document the release decision and remaining risks.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  math(c) ? 4 : 0,
  c.stage === 3 && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.notes.spec =
    c.mode === 2
      ? "@pytest.fixture\ndef edge():\n    # Return the boundary input\n\ndef test_edge(edge):\n    # Assert the required result"
      : starter;
  c.stage = 0;
}
export function restore(c) {
  if (
    ![0, 1, 2, 3].includes(c.stage) ||
    typeof c.notes.spec !== "string" ||
    c.tests.some((t) => typeof t.spec !== "string") ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length ||
    c.experiments.length !== c.stage ||
    c.experiments.some((name, i) => name !== names[i + 1]) ||
    (c.stage === 3 && !passed(c))
  )
    throw Error("Invalid release rehearsal.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "regMath")
    return math(c)
      ? "✓ Both accuracies and the drop agree."
      : "Count correct decisions out of ten for each release. Subtract candidate percentage from baseline.";
  if (a === "regTests") {
    let ok = false;
    try {
      ok = evaluate(c.body, c.notes.spec).ok;
    } catch {}
    c.tests.push({ body: c.body, spec: c.notes.spec, help: c.help, ok });
    return "";
  }
  if (["rollback", "smoke", "promote"].includes(a)) {
    if (a === "promote" && (c.stage !== 2 || !passed(c)))
      return "Blocked · verify the restored release and pass the repair checks first.";
    if ((a === "rollback" && c.stage !== 0) || (a === "smoke" && c.stage !== 1))
      return "Follow the rehearsal steps in order.";
    if (a === "smoke") {
      const baseline = builds[0];
      const run = parse("return score " + baseline.operator + " " + threshold);
      if (
        !run(threshold) ||
        !scores.every((x, i) => Number(run(x)) === baseline.guesses[i])
      )
        return "Restored predictions differ. Stop the release.";
    }
    c.stage++;
    c.experiments.push(names[c.stage]);
    return [
      "",
      "Restored the baseline bundle. Verify its outputs.",
      "✓ Boundary and all ten decisions match the baseline.",
      "✓ Patch promoted in this rehearsal only.",
    ][c.stage];
  }
  if (a === "regFinish") {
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
  const value = parse(body)(threshold);
  return [
    ["def keep(score):", "Define keep. Its body waits for a call."],
    ["score = 70", "score · integer · the documented boundary"],
    [
      "actual = keep(score)",
      "Call keep with 70. Pause the assignment until return.",
    ],
    ["    " + body, "Return · Boolean · " + (value ? "True" : "False")],
    [
      "actual = keep(score)",
      "actual · Boolean · " + (value ? "True" : "False") + " from the call",
    ],
    [
      "assert actual == True",
      value
        ? "PASS · no printed output."
        : "FAIL · AssertionError. The boundary signal was discarded.",
    ],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 5 ? value : null,
  }));
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / REGRESSION TESTING</div><h2>Protect a promise</h2>
 <p>A regression is a behaviour that used to work and now fails. A unit test checks one small piece of code. Imagine a ticket scanner that must accept a group of exactly five people.</p>
 ${code("def admit(size):\n    return size < 5\n\nassert admit(5) == True")}
 <p>def defines a function. Its name is admit and the parameter size receives the number in parentheses. The colon starts the body. The indented return sends a Boolean answer, True or False, back to the caller.</p>
 <p>The last line calls admit with the argument 5. The symbol &lt; means strictly less than, so the call returns False. Two equals signs compare that answer with the promised True. assert stops with AssertionError when the comparison is false. Remove it and the defect can pass unnoticed.</p>
 ${code("def admit(size):\n    return size <= 5\n\nassert admit(5) == True")}
 <p>Including equality with &lt;= fixes the boundary. The assertion now passes silently. A failing check is often called red and a passing one green. Check six people too, in case the change lets everyone in.</p></section>
 <section><h2>Reuse the same test input</h2><p>pytest is a Python test runner. A fixture is a function that prepares an input for a test. With the repaired admit function available, this is a complete example.</p>
 ${code("import pytest\n\n@pytest.fixture\ndef group():\n    return 5\n\ndef test_group(group):\n    assert admit(group) == True")}
 <ol><li>Import makes the pytest library available by name.</li><li>The dot selects fixture. The @ decorator registers the function below as a data provider.</li><li>Empty parentheses mean group needs no arguments. Its indented body returns 5.</li><li>pytest finds functions starting with test_. The parameter named group requests that fixture. pytest runs it first and passes in 5.</li><li>The indented assertion checks the result. A missing fixture is a setup error, different from finding a wrong answer.</li></ol>
 <p>Choose an input that fails for the known defect and passes when fixed. Testing four people would pass both versions and miss this bug.</p></section>
 <section><h2>Decide before comparing</h2><p>Use the same labelled examples and set a maximum allowed drop before checking a release. For example, four correct out of five is 80%. Three out of five is 60%.</p>
 ${code("Old  ■■■■□  80%\nNew  ■■■□□  60%")}
 <p>Each filled block is a match. The gap is 80 − 60 = 20 percentage points.</p>
 ${code("old = 100 * 4 / 5\nnew = 100 * 3 / 5\ndrop = old - new\nprint(drop <= 20)")}
 <p>Assign two percentages by multiplying the correct count by 100 and dividing by total. Subtract in the stated order. The last line prints True because the allowed drop includes equality. A separate mandatory safety check can still block release.</p>
 ${next("Evidence", "Audit the release")}</section>`;
}
function evidence(c, { note, btn, code, feedback, next, link }) {
  return `<section><h2>Release contract · fixed before review</h2>
 <p>Keep every signal scoring 70 or higher. Compare on the same ten synthetic signals. A drop of at most 10 percentage points is allowed for this exercise. The boundary test must also pass. A point score is an integer from 0 to 100. It is not a probability.</p>
 <p>Dataset ${data.dataset} · frozen model ${data.model}. The table shows recorded Python decisions. A 1 means keep, a 0 means discard. Truth is the expert label. Compare each release column with truth.</p>
 <table><caption>Identical signals · versioned policies</caption><thead><tr><th>ID</th><th>Score</th><th>Truth</th><th>1.0</th><th>1.1</th></tr></thead><tbody>${scores.map((x, i) => `<tr><th>${i + 1}</th><td>${x}</td><td>${labels[i]}</td><td>${builds[0].guesses[i]}</td><td>${builds[1].guesses[i]}</td></tr>`).join("")}</tbody></table>
 ${c.mode === 0 ? "<p>Inspect signal 2. Compare signal 8 too. Was its error introduced in 1.1?</p>" : ""}
 ${note("old", "Baseline 1.0 accuracy (%)")}${note("new", "Candidate 1.1 accuracy (%)")}${note("drop", "Drop in percentage points")}
 ${btn("regMath", "Check comparison")}<p id="reconcile" role="status">${feedback}</p></section>
 <section><h2>Read the candidate</h2>
 ${code("def keep(score):\n    return score > 70\n\nscore = 70\nactual = keep(score)\nassert actual == True")}
 <p>One equals sign stores a value. The function receives the stored score and returns whether it is strictly greater than 70. The last line checks the returned value against the contract.</p>
 ${note("prediction", "What will the assertion do? Should the accuracy check alone allow release?")}${link("Start", "Review pytest basics")}${next("Debugger", "Trace the assertion")}</section>`;
}
function results(c) {
  const last = c.tests.at(-1);
  if (last?.body !== c.body || last.spec !== c.notes.spec) return "";
  try {
    const r = evaluate(c.body, c.notes.spec);
    return `<h3>${r.ok ? "✓ Regression checks passed" : "Review the checks"}</h3>
 <p>Candidate 1.1 · ${r.red ? "FAIL · AssertionError" : "PASS · the test missed the defect"}</p>
 <p>Edited rule · ${r.green ? "PASS" : "FAIL · AssertionError"}</p>
 <p>Policy on all 101 integer scores · ${r.contract ? "PASS" : "FAIL"}<br>Edited accuracy · ${r.correct}/10 = ${r.percent}%</p>
 <p>${r.ok ? "The same assertion fails on 1.1 and passes on your repair." : !r.red ? "Choose the exact score where the candidate breaks its promise." : "Check the expected Boolean against the promise and verify both sides of 70."}</p>`;
  } catch (e) {
    return e.message;
  }
}
function workshop(c, { note, btn, code, esc, next }) {
  return `<section><h2>Catch the regression first</h2>
 <p>pytest is already imported in this example. Edit the fixture and assertion. Keep both headers. Replace any comment lines with your own instructions. Use four spaces for each body, return an integer from 0 to 100 and compare keep(edge) with True or False. Run the checks before changing the rule.</p>
 <label>Your pytest fixture and test<textarea rows="8" maxlength="400" data-note="spec" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(c.notes.spec)}</textarea></label>
 <h3>Patch the decision</h3>
 <p>Edit only the return line. The function header and indentation are supplied. Compare score with an integer using &lt;, &lt;=, ==, &gt; or &gt;=.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${note("edit", "Your return line")}</section></div>
 <p>Local JavaScript evaluates these limited Python forms. Your test runs against the original and your edit. A separate check tries every allowed score.</p>
 <div class="actions">${btn("regTests", "Run checks", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "Which input changed between versions?",
   "Choose the first score that must be kept. Expect True.",
   "Include equality in the return comparison.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code("import pytest\n\ndef keep(score):\n    " + reference + "\n\n" + fixture) : ""}
 <div id="regResults" role="status">${results(c)}</div>${next("Model", "Rehearse the release")}</section>`;
}
function lab(c, { note, btn, feedback, link }) {
  const verified = passed(c);
  const active = builds[[1, 0, 0, 2][c.stage]];
  return `<section><div class="tag">RELEASE REHEARSAL / LOCAL ONLY</div><h2>Two independent checks</h2>
 <p>Dataset ${data.dataset} and model ${data.model} stay fixed. Only the decision settings change. Compare the same ten scores with the same labels. The maximum drop is ${tolerance} points from version 1.0.</p>
 <table><caption>Accuracy and mandatory boundary test</caption><thead><tr><th>Build</th><th>Settings</th><th>Score</th><th>Test</th></tr></thead><tbody>${builds
   .slice(0, verified ? 3 : 2)
   .map(
     (b) =>
       `<tr><th>${b.version}</th><td>${b.settings}</td><td>${b.percent}%</td><td class="${b.exit ? "bad" : "good"}">${b.exit ? "FAIL" : "PASS"}</td></tr>`,
   )
   .join("")}</tbody></table>
 <p>Recorded with Python and pytest ${data.pytest}. Each recorded build ran the same fixture at 70. Exit code 1 means that assertion failed. Code 0 means it passed. The candidate meets the accuracy tolerance but fails a mandatory test.</p>
 <p>The isolated trial starts on candidate 1.1. Rollback means restoring the previous model and settings together. Verify the restored bundle before promoting the patch. Promotion here only changes this local rehearsal.</p></section>
 <section><h2>Active · ${active.version}</h2><p>${data.model} · ${active.settings} · ${data.dataset}</p>
 <div class="actions">${c.stage === 0 ? btn("rollback", "Restore 1.0", "primary") : c.stage === 1 ? btn("smoke", "Verify restored outputs", "primary") : c.stage === 2 ? btn("promote", "Promote 1.1.1", "primary") : "✓ Trial complete"}</div>
 <p id="reconcile" role="status">${feedback}</p>
 <h3>Release history</h3>${names
   .slice(0, c.stage + 1)
   .map((x) => "<p>" + x + "</p>")
   .join("")}
 <p>Signal 8 still disagrees with the expert label. This small regression set checks known behaviour. It cannot establish future accuracy. A fresh evaluation would be needed before real use.</p>
 ${note("explanation", "Why roll back despite the tolerated drop? Cite the test, versions, restoration check and remaining risk.")}
 ${c.mode === 3 ? "Practice only" : btn("regFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}${link("Repair", "Review tests")}</section>`;
}
export function page(c, ui) {
  switch (c.page) {
    case "Desk":
      return `<article class="hero dish"><div class="tag">CASE 014 &nbsp; / &nbsp; NIGHT ARRAY</div><h1>The Regression</h1><p>A radio telescope stopped saving a signal after a software update. The new release passed its accuracy check. Is it safe to keep running?</p><div class="actions">${ui.next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Release incident · 1.0 → 1.1</h2><p>The model is unchanged. Find the broken promise, write a test that catches it and practise restoring the previous release.</p><p>Synthetic signals · recorded pytest results and local browser checks.</p>${ui.link("Evidence", "Inspect the releases")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger": {
      const h = steps(c);
      return `<section><h2>Trace the mandatory check</h2><p>Browser replay of the fixed contract test at score 70. Steps show execution order. The call appears twice to show the pause and the returned value. Select a step to pause after it.</p>
 ${playback(c, ui, h, c.step >= 3 && h.at(-1).output === false ? '<p class="bad">First divergence at step 4 · the function rejected a required signal.</p>' : "")}
 ${ui.note("diagnosis", "Which comparison broke the promise? Why would testing 71 miss it?")}${ui.next("Repair", "Build the regression test")}</section>`;
    }
    case "Repair":
      return workshop(c, ui);
    case "Model":
      return lab(c, ui);
  }
}

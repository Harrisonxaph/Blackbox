import data from "./clue.json" with { type: "json" };
const { models, valid, swap, actual, shuffles, seed } = data;
const names = models[0].features;
const original = "cols = [0, 1]",
  reference = "cols = [1]";
export function parse(body) {
  const match =
    /^[ \t]*cols[ \t]*=[ \t]*\[[ \t]*([01](?:[ \t]*,[ \t]*[01])?)[ \t]*\][ \t]*$/.exec(
      body,
    );
  if (!match)
    throw Error(
      "Assign cols a list of column numbers. Use square brackets and choose from 0 and 1.",
    );
  const indices = match[1].split(",").map(Number);
  if (new Set(indices).size !== indices.length)
    throw Error("Repeated column. Select each input only once.");
  if (indices[0] === 1 && indices.length === 2)
    throw Error(
      "Keep the original order to isolate removal. Use ascending indexes.",
    );
  return models.find(
    (m) => m.features.join() === indices.map((i) => names[i]).join(),
  );
}
export function score(rows, model = models[0]) {
  const j = names.indexOf(model.split);
  if (
    j < 0 ||
    rows.length !== actual.length ||
    rows.some(
      (r) =>
        !Array.isArray(r) ||
        r.length !== 2 ||
        ![0, 1].includes(r[0]) ||
        ![0, 1].includes(r[1]),
    )
  )
    throw Error("Expected two binary readings for each validation lap.");
  const predictions = rows.map((r) => Number(r[j] > 0.5));
  const count = predictions.filter((x, i) => x === actual[i]).length;
  return { predictions, count, pct: (100 * count) / actual.length };
}
export function trial(j) {
  const baseline = score(valid).pct;
  const drops = shuffles[j].map((rows) => baseline - score(rows).pct);
  const min = Math.min(...drops),
    max = Math.max(...drops);
  return {
    drops,
    min,
    max,
    mean: drops.reduce((a, b) => a + b, 0) / drops.length,
  };
}
function verify(body) {
  const m = parse(body);
  return (
    m.features.length === 1 &&
    score(valid, m).count >= 8 &&
    score(swap, m).count >= 8
  );
}
function passed(c) {
  const t = c.tests.at(-1);
  return t?.body === c.body && t.ok && verify(c.body);
}
function math(c) {
  const { mean, min, max } = trial(0);
  return [mean, max - min].every(
    (v, i) => Number(c.notes[["mean", "width"][i]]) === v,
  );
}
function compared(c) {
  return names.every((n) => c.experiments.includes(n));
}
function outstanding(c) {
  if (c.mode === 3) return "Practice only.";
  if (!c.notes.prediction?.trim()) return "Record your hypothesis in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to print and explain the fault.";
  if (!compared(c)) return "Log both feature experiments.";
  if (!math(c)) return "Recheck the beacon mean and range.";
  if (!passed(c)) return "Verify the current repair in the workshop.";
  if (!c.notes.explanation?.trim())
    return "Record your conclusion and a further check.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  math(c) ? 4 : 0,
  compared(c) && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.column = 0;
  c.repeat = 0;
}
export function restore(c) {
  if (
    ![0, 1].includes(c.column) ||
    ![0, 1, 2, 3, 4].includes(c.repeat) ||
    c.notes.edit !== c.body ||
    !c.experiments.every((x) => names.includes(x)) ||
    c.step >= steps(c).length
  )
    throw Error("Invalid track record.");
  c.done = c.done && !outstanding(c);
}
export function action(c, a) {
  if (/^column[01]$/.test(a)) {
    c.column = Number(a.at(-1));
    return "";
  }
  if (/^repeat[0-4]$/.test(a)) {
    c.repeat = Number(a.at(-1));
    return "";
  }
  if (a === "logClue") {
    const name = names[c.column];
    if (!c.experiments.includes(name)) c.experiments.push(name);
    return "Logged five runs for " + name + ".";
  }
  if (a === "clueMath")
    return math(c)
      ? "✓ Mean and range agree."
      : "Add all five beacon drops and divide by five. For range subtract the smallest from the largest.";
  if (a === "clueTests") {
    let ok = false;
    try {
      ok = verify(c.body);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "clueFinish") {
    const reason = outstanding(c);
    c.done = !reason;
    return reason || "✓ Case saved. Written reasoning awaits review.";
  }
}
export function steps(c) {
  const body =
    c.trace === "fixed"
      ? reference
      : c.trace === "proposal"
        ? c.body
        : original;
  const m = parse(body),
    result = score(swap, m);
  return [
    [
      "from sklearn.tree import DecisionTreeClassifier",
      "Import the tree blueprint from scikit-learn.",
    ],
    [body, "cols · list of integers → " + m.features.join(", ")],
    [
      "tree = DecisionTreeClassifier(max_depth=1, random_state=73)",
      "tree · classifier with room for one question, still untrained.",
    ],
    [
      "tree.fit(train[:, cols], labels)",
      "Fitted tree asks whether " + m.split + " > 0.5. A 1 predicts skid.",
    ],
    [
      "guesses = tree.predict(swap[:, cols])",
      "guesses · array [" + result.predictions.join(", ") + "]",
    ],
    [
      "print(guesses)",
      "Output · [" +
        result.predictions.join(" ") +
        "] · " +
        result.count +
        "/10 match after reversal.",
    ],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 5 ? result.predictions : null,
  }));
}
function debuggerPage(c, { btn, note, next, speed, timer, esc }) {
  const history = steps(c),
    s = history[c.step],
    end = c.step === history.length - 1 ? "disabled" : "";
  return `<section><h2>Trace the reversed beacon</h2><p>Browser replay with recorded scikit-learn splits. Select a line to pause after it. The highlight marks the last instruction executed.</p>
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference") : ""}</div>
 <div class="trace">${history.map((t) => btn("line" + t.line, (c.points.includes(t.line) ? "● " : "  ") + t.line + "  " + esc(t.src), s === t ? "current" : "", "aria-pressed=" + c.points.includes(t.line))).join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", end)}${btn("run", timer ? "Pause" : "Run", "", end)}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <p role="status">${s.info}</p>${c.step >= 4 && history[5].output[0] !== actual[0] ? '<p class="bad">First miss · lap 1. The model predicts a skid on a safe lap.</p>' : ""}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, i) => btn("jump" + i, t.line + " · " + t.info))
   .join("")}</details>
 ${note("diagnosis", "Which question did the tree learn? Why does reversal matter?")}${next("Model", "Test each clue")}</section>`;
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / FEATURE SELECTION</div><h2>Which clues can the model see?</h2>
 <p>A feature is one input. Each lap has two switches. A 1 means yes, a 0 means no.</p>
 ${code("lap = [1, 0]\nindex = 0\nprint(lap[index])")}
 <p>Line 1 names a list of whole numbers. The comma separates beacon on and low grip detected. Line 2 saves a position. Square brackets after lap read that position, counting from zero. Line 3 prints 1. Change index to 1 and it prints 0. Without line 2 Python cannot find index.</p></section>
 <section><h2>Learn one question</h2><p>A decision tree sorts examples by asking questions. Our tree tries one split and prefers groups with fewer mixed outcomes. A column matching every skid separates the groups perfectly.</p>
 ${code(
   steps({ trace: "broken" })
     .map((t) => t.src)
     .join("\n"),
 )}
 <ol><li>Import makes the named class available. A class is a blueprint. sklearn.tree is the tree part of the scikit-learn library.</li>
 <li>Assign a list of allowed column positions to cols. Removing an index hides that clue.</li>
 <li>Parentheses build a classifier, a model that picks a category. Named settings limit depth to one question and fix the random seed for repeatability. More depth allows more questions.</li>
 <li>The dot calls fit on this tree. train is a NumPy table. The colon takes every row, then the comma separates the selected columns. labels supplies one observed skid result per row. Skip fitting and prediction fails.</li>
 <li>predict returns one guess per row of swap, our validation table with reversed lights. Use the same columns in the same order or the model may fail or misread them.</li>
 <li>print displays those guesses. Removing it hides the output without changing the model.</li></ol></section>
 <section><h2>Measure reliance</h2><p>Shuffle one column like a deck of cards. Keep outcomes, other readings and model fixed. If 9 of 10 correct becomes 6 of 10, accuracy falls from 90% to 60%. Subtract to measure the loss in percentage points.</p>
 ${code("before = 90\nafter = 60\ndrop = before - after\nprint(drop)")}
 <p>Each of the first two lines stores a percentage. The third takes the difference in that order. The fourth shows 30. A negative drop means the shuffle helped.</p>
 <p>Repeat because luck changes the order. Three illustrative drops in points</p>
 ${code("20  ▰▰\n30  ▰▰▰\n40  ▰▰▰▰")}
 <p>One block means ten points. Mean = (20 + 30 + 40) ÷ 3 = 30 points shared equally across runs. Range = 40 − 20 = 20 points between extremes.</p>
 ${code("drops = [20, 30, 40]\nmean = sum(drops) / len(drops)\nwidth = max(drops) - min(drops)")}
 <p>Store the runs together. sum adds them, len counts them and / divides to give a decimal number. max and min pick the extremes. An empty list has no extremes or valid divisor. A few runs cannot bound future losses.</p>
 ${next("Evidence", "Read the lap log")}</section>`;
}
function table(rows, model = models[0]) {
  const { predictions } = score(rows, model);
  return `<table><caption>Binary readings and outcomes · 1 means yes</caption><thead><tr>${["Lap", "Light", "Low grip", "Guess", "Skid"].map((t) => "<th>" + t + "</th>").join("")}</tr></thead><tbody>${rows.map(([b, g], i) => `<tr><th scope="row">${i + 1}</th><td>${b}</td><td>${g}</td><td>${predictions[i]}</td><td>${actual[i]}</td></tr>`).join("")}</tbody></table>`;
}
function inspector(c, { btn, code, note, next, feedback }) {
  const j = c.column,
    r = trial(j),
    rows = shuffles[j][c.repeat],
    result = score(rows);
  const picker = (prefix, labels, selected) =>
    labels
      .map((n, i) =>
        btn(
          prefix + i,
          n,
          i === selected ? "selected" : "",
          "aria-pressed=" + (i === selected),
        ),
      )
      .join("");
  return `<section><div class="tag">PERMUTATION IMPORTANCE · SEED ${seed}</div><h2>Shuffle one clue</h2>
 <p>Use the original ten validation laps. Move only the selected readings between laps. The fitted tree stays fixed. Browser scores use recorded scikit-learn shuffles. Choose a repeat to inspect it.</p>
 <div class="actions">${picker("column", names, j)}</div>
 <div class="actions">${picker(
   "repeat",
   r.drops.map((_, i) => "Run " + (i + 1)),
   c.repeat,
 )}</div>
 <div role="status"><h3>${names[j]} · run ${c.repeat + 1}</h3>
 <p>${result.count} of 10 correct · 100% − ${result.pct}% = ${r.drops[c.repeat]} points lost</p>
 ${r.drops.map((v, i) => `<div class="clue-bar"><span>Run ${i + 1}</span><meter aria-label="Run ${i + 1} drop in points" min="0" max="100" value="${v}"></meter><strong>${v} pt</strong></div>`).join("")}
 <p>Rows show repeats. Bar length shows accuracy lost from 0 to 100 points. A longer bar means more reliance for this tree on these laps. A zero can hide a useful but unused input.</p></div>
 <details><summary>Inspect shuffled laps</summary>${table(rows)}</details>
 <details><summary>How Python generated the runs</summary>${code("from sklearn.inspection import permutation_importance\nresult = permutation_importance(tree, valid, actual,\n    n_repeats=5, random_state=73)\nprint(result.importances * 100)")}
 <p>Import the inspection function. Pass the original fitted tree, unchanged validation table and true outcomes in order. Parentheses keep the call open across lines. Five repeats use seed 73. The returned object stores accuracy differences as fractions in importances. Multiply by 100 for points. The generator also records the rows at each score.</p></details>
 ${btn("logClue", "Log five runs", "primary")}<p id="reconcile" role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <h3>Experiment log</h3>${c.experiments.map((n) => "<p>" + n + " · " + trial(names.indexOf(n)).drops.join(", ") + " points</p>").join("") || "Log both columns to compare."}</section>
 <section><h2>Summarise the beacon runs</h2><p>Add the five beacon drops and divide by five. Find their spread by subtracting the smallest from the largest.</p>
 ${note("mean", "Mean drop in points")}${note("width", "Range in points")}${btn("clueMath", "Check summary")}<p id="clueStatus" role="status">${feedback.startsWith("Logged") ? "" : feedback}</p>
 <p>Permutation tests reliance. Removing an input and training again asks whether another clue can take its place. Correlated inputs often move together, so shuffling one can create unusual combinations.</p>${next("Repair", "Try feature removal")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const m = parse(c.body);
    return `<h3>${passed(c) ? "✓ Both checks passed" : "Review feature selection"}</h3>
 <p>Recorded scikit-learn refit · question on ${m.split}. Browser totals count matching guesses out of ten on each panel.</p>
 <table><caption>Validation matches</caption><thead><tr><th>Tree</th><th>Usual</th><th>Reversed</th></tr></thead><tbody>${[models[0], m].map((t, i) => `<tr><th>${i ? "Edit" : "Original"}</th><td>${score(valid, t).count}</td><td>${score(swap, t).count}</td></tr>`).join("")}</tbody></table>
 <p>${passed(c) ? "Notice the cost on usual laps. A more stable score still leaves errors." : m.features.length === 2 ? "Remove one column to test the alternative." : "The retained clue fails under reversal. Revisit the tree’s question."}</p>
 <details><summary>Check edited predictions after reversal</summary>${table(swap, m)}</details>`;
  } catch (e) {
    return e.message;
  }
}
export function page(c, ui) {
  const { btn, link, code, next, note, feedback } = ui;
  switch (c.page) {
    case "Desk":
      return `<article class="hero kart"><div class="tag">CASE 009 &nbsp; / &nbsp; NIGHT CIRCUIT</div><h1>The Wrong Clue</h1><p>A kart’s skid detector gets all ten laps right. Then a technician reverses the track lights and every prediction fails. Which clue was it following?</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Trackside report</h2><p>The crew wants to switch off the lights to prevent skids. Can a prediction tell us what causes a crash?</p><p>Fictional telemetry · 20 training laps and 10 validation laps. The reversed panel reuses those same ten laps as a stress test.</p>${link("Evidence", "Inspect laps")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return `<section><h2>The watering schedule</h2><p>On wet drills the crew turns on a beacon and sprays the bend. In these synthetic laps every wet run ends in a skid. The low_grip sensor sometimes misreads the surface. Both signals arrive before the bend.</p>
 <p>Light is column 0 (beacon), low grip is column 1. Guess is the recorded tree’s prediction. Skid is the observed answer. Compare the two rightmost columns.</p>
 ${table(valid)}<details><summary>Reverse only the lights</summary><p>Swap 0 and 1 in the first input. No tyres, sensor readings or outcomes change.</p>${table(swap)}</details>
 <details><summary>Training data</summary>${code("Light, low grip → skid\n" + data.training.map((row, i) => row.join(", ") + " → " + data.labels[i]).join("\n"))}</details>
 ${c.mode === 0 ? "<p>Compare laps 3 and 8. Where do the clues disagree?</p>" : ""}
 ${note("prediction", "Which column will hurt accuracy most when shuffled? Why?")}${link("Start", "Review tree basics")}${next("Debugger", "Trace the detector")}</section>`;
    case "Debugger":
      return debuggerPage(c, ui);
    case "Model":
      return inspector(c, ui);
    case "Repair":
      return `<section><h2>Remove one input and refit</h2><p>Keep at least 8 of 10 correct on each panel. Use the same 20 training laps, depth and seed. The local interpreter accepts one Python assignment to cols, a list of integer indexes in original order. Column 0 is beacon and column 1 is low_grip.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${note("edit", "Your column selection")}</section></div>
 <div class="actions">${btn("clueTests", "Test selection", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "Find the input changed by the technician.",
   "Try keeping only the sensor unaffected by the wiring.",
   "A one-item list still needs brackets.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(reference) : ""}
 <div id="clueResults" role="status">${results(c)}</div></section>
 <section><h2>Would turning off the light help?</h2><p>The drill schedule affects both the light and the surface. This shared influence is a confounder. The light can stand in for the schedule as a proxy, creating a misleading association with skids. Reversing recorded bits tests the detector. It cannot show what a driver would do under a different light.</p>
 ${note("explanation", "Explain the score trade-off and why importance cannot prove cause. What would you vary and hold fixed in a safe simulator?")}
 ${c.mode === 3 ? "Practice only" : btn("clueFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="clueStatus" role="status">${feedback}</p>${link("Model", "Review shuffles")}</section>`;
  }
}

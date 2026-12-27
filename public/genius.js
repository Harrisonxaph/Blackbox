import fixture from "./genius.json" with { type: "json" };
const { archive, valid, duplicates, runs } = fixture;
for (const table of [archive, valid]) {
  table.forEach(Object.freeze);
  Object.freeze(table);
}
const splits = ["archive", "early", "eligible"],
  features = ["ticket", "later", "heat"],
  scopes = ["data", "train"];
const first = { split: "archive", feature: "ticket", scope: "data" };
const clean = { split: "eligible", feature: "heat", scope: "train" };
const id = (r) => [r.split, r.feature, r.scope].join("/");
const configs = new Map(
  runs.map((r) => [
    id(r),
    { split: r.split, feature: r.feature, scope: r.scope },
  ]),
);
function snippet({ split, feature, scope }) {
  return (
    "train = " +
    split +
    '\nfeature = "' +
    feature +
    '"\nfit = ' +
    (scope === "train" ? "train" : "pd.concat([train, valid])")
  );
}
const tail = [
  "centre = fit[feature].mean()",
  "signal = valid[feature] - centre",
  "predicted = signal >= 0",
  'correct = predicted == valid["fault"]',
  "print(correct.sum())",
];
const listing = (body) => body.split("\n").concat(tail);
export function parse(body) {
  const lines = body.trimEnd().split("\n");
  const split = /^train *= *(archive|early|eligible) *$/.exec(lines[0])?.[1];
  const feature = /^feature *= *(["'])(ticket|later|heat)\1 *$/.exec(
    lines[1],
  )?.[2];
  const fit =
    /^fit *= *(train|pd\.concat\( *\[ *train *, *valid *\] *\)) *$/.exec(
      lines[2],
    )?.[1];
  if (!split)
    throw Error(
      "Line 1 · assign train one of archive, early or eligible. These table names have no quotes.",
    );
  if (!feature)
    throw Error(
      'Line 2 · assign feature a quoted column name. Use "ticket", "later" or "heat".',
    );
  if (!fit || lines.length !== 3)
    throw Error(
      "Line 3 · assign fit either train or pd.concat([train, valid]). Use three lines in total.",
    );
  return { split, feature, scope: fit === "train" ? "train" : "data" };
}
export function partition(raw, check) {
  if (
    !Array.isArray(raw) ||
    !Array.isArray(check) ||
    !raw.length ||
    !check.length
  )
    throw Error("Both tables need rows.");
  for (const row of [...raw, ...check]) {
    if (
      !row.robot ||
      !Number.isInteger(row.day) ||
      ![0, 1].includes(row.fault) ||
      !features.every((k) => Number.isFinite(row[k]))
    )
      throw Error("Missing or invalid event data.");
  }
  const cutoff = Math.min(...check.map((r) => r.day));
  const ids = new Set(check.map((r) => r.robot));
  const early = raw.filter((r) => r.day < cutoff);
  const eligible = early.filter((r) => !ids.has(r.robot));
  if (!eligible.length) throw Error("No eligible training rows remain.");
  return { archive: raw, early, eligible, cutoff, ids };
}
// Intentional contamination is confined to this labelled teaching case.
export function audit(config, raw = archive, check = valid) {
  if (!configs.has(id(config))) throw Error("Unknown experiment.");
  const { split, feature, scope } = config;
  const tables = partition(raw, check);
  const training = tables[split];
  const fit = scope === "train" ? training : [...training, ...check];
  const centre = fit.reduce((sum, r) => sum + r[feature], 0) / fit.length;
  const predictions = check.map((r) => Number(r[feature] - centre >= 0));
  return {
    split,
    feature,
    scope,
    centre,
    predictions,
    hits: predictions.filter((x, i) => x === check[i].fault).length,
    training: training.length,
    fit: fit.length,
    overlap: training
      .filter((r) => tables.ids.has(r.robot))
      .map((r) => r.robot),
    late: training.filter((r) => r.day >= tables.cutoff).map((r) => r.robot),
  };
}
export function verify(body) {
  const config = parse(body),
    r = audit(config);
  const shifted = audit(
    config,
    archive,
    valid.map((row, i) => (i ? row : { ...row, heat: 65 })),
  );
  const expected = runs.find((t) => id(t) === id(clean));
  return [
    [!r.late.length, "All training days precede validation"],
    [!r.overlap.length, "No validation robot appears in training"],
    [r.feature !== "ticket", "No field derived from the answer"],
    [r.feature !== "later", "Only information available at 08:00"],
    [
      r.scope === "train" && r.centre === shifted.centre,
      "Training-only mean stays fixed when a validation reading changes",
    ],
    [
      r.centre === expected.centre &&
        r.predictions.every((v, i) => v === expected.predictions[i]) &&
        shifted.predictions.every(
          (v, i) => v === fixture.shifted.predictions[i],
        ),
      "Predictions and centre match independent Pandas controls",
    ],
  ];
}
const selected = (c) =>
  c.trace === "broken"
    ? snippet(first)
    : c.trace === "fixed"
      ? snippet(clean)
      : c.body;
const fmt = (x) => String(+x.toFixed(3));
const score = (r) =>
  r.hits + " / " + valid.length + " · " + (100 * r.hits) / valid.length + "%";
const vector = (xs) => "[" + xs.join(", ") + "]";
const bool = (xs) => vector(xs.map((x) => (x ? "True" : "False")));
export function steps(c) {
  const config = parse(selected(c)),
    r = audit(config);
  const state = {},
    history = [];
  function save(name, value, type, info, unsafe = false) {
    state[name] = value;
    history.push({
      line: history.length + 1,
      info,
      type,
      name,
      unsafe,
      state: { ...state },
      output: name === "Output" ? value : null,
    });
  }
  save(
    "train",
    r.training + " rows",
    "DataFrame",
    "Select " + r.split + " as the training table.",
    !!(r.overlap.length || r.late.length),
  );
  save(
    "feature",
    r.feature,
    "str",
    "Choose the measurement by its column name.",
    r.feature !== "heat",
  );
  save(
    "fit",
    r.fit + " rows",
    "DataFrame",
    "Choose which rows supply the mean.",
    r.scope !== "train",
  );
  save(
    "centre",
    fmt(r.centre),
    "float",
    "Add the selected values and divide by " + r.fit + ".",
  );
  save(
    "signal",
    vector(valid.map((v) => fmt(v[r.feature] - r.centre))),
    "Series",
    "Subtract the same centre from each validation value.",
  );
  save(
    "predicted",
    bool(r.predictions),
    "Boolean Series",
    "A nonnegative result predicts a fault.",
  );
  save(
    "correct",
    bool(r.predictions.map((v, i) => v === valid[i].fault)),
    "Boolean Series",
    "Compare predictions with observed faults. Now the answers may be used for scoring.",
  );
  save(
    "Output",
    String(r.hits),
    "int",
    "Count True entries and print the number correct.",
  );
  return history;
}
function passed(c) {
  try {
    return (
      c.tests.at(-1)?.body === c.body && verify(c.body).every(([ok]) => ok)
    );
  } catch {
    return false;
  }
}
const evidence = [
  ["copy", "R09"],
  ["repeat", "R11"],
  ["future", "R13"],
  ["mean", "6"],
];
const mistake = (c) =>
  evidence.find(([key, value]) => c.notes[key]?.trim().toUpperCase() !== value);
const compared = (c) =>
  ["eligible/heat/data", "eligible/heat/train"].every((x) =>
    c.experiments.includes(x),
  );
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (mistake(c))
    return "Check the three robot IDs and mean in Evidence Laboratory.";
  if (!c.notes.prediction?.trim())
    return "Write a prediction before closing the case.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to print and describe the leaks in Python Debugger.";
  if (!passed(c)) return "Pass the repair checks with your current code.";
  if (!compared(c)) return "Log eligible and heat with both mean settings.";
  if (!c.notes.explanation?.trim())
    return "Explain the controlled comparison and limitations.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  c.notes.mean?.trim() === "6" ? 4 : 0,
  !mistake(c) && compared(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = snippet(first);
  c.config = id(first);
}
export function restore(c) {
  if (
    !configs.has(c.config) ||
    c.experiments.some((x) => !configs.has(x)) ||
    c.step >= steps(c).length ||
    c.notes.edit !== c.body
  )
    throw Error("Invalid audit attempt.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "auditRows") {
    const wrong = mistake(c);
    if (!wrong) return "✓ All IDs and the training mean agree.";
    return {
      copy: "Find a robot with identical values on the same day.",
      repeat: "Which validation robot also appears before day 9?",
      future: "Look for a day later than the entire validation period.",
      mean: "Use the eight eligible heat readings. Divide their sum by eight.",
    }[wrong[0]];
  }
  if (a === "leakTests") {
    let ok = false;
    try {
      ok = verify(c.body).every(([v]) => v);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (a === "leakFinish") {
    const reason = remaining(c);
    c.done = !reason;
    return reason || "✓ Case saved. Written reasoning awaits review.";
  }
  for (const [key, options] of Object.entries({
    split: splits,
    feature: features,
    scope: scopes,
  })) {
    if (a.startsWith("set" + key)) {
      const value = a.slice(3 + key.length);
      if (options.includes(value))
        c.config = id({ ...configs.get(c.config), [key]: value });
      return "";
    }
  }
  if (a === "logAudit") {
    if (!c.experiments.includes(c.config)) c.experiments.push(c.config);
    return "Logged " + c.config;
  }
}
function table(rows, label, highlight = false) {
  return `<table class="auditRows"><caption>${label}</caption><thead><tr>${["Robot", "Day", "Heat", "Later", "Ticket", "Fault"].map((t) => '<th scope="col">' + t + "</th>").join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr><th scope="row">${highlight && duplicates.includes(i) ? "★ " : ""}${r.robot}</th><td>${r.day}</td><td>${r.heat}</td><td>${r.later}</td><td>${r.ticket}</td><td>${r.fault}</td></tr>`).join("")}</tbody></table>`;
}
const warning =
  '<div class="tag">TEACHING EXPERIMENT · INTENTIONAL LEAKAGE</div>';
function lesson(code, next) {
  return `<section><div class="tag">01 / THE DECISION CLOCK</div><h2>Could you know it at 08:00?</h2>
 <p>Imagine predicting a match before kick-off using the final score. The result looks excellent because the answer slipped into the clues. Engineers call this leakage.</p>
 <p>A target is the answer we want to predict. A feature is a clue. A field created from the answer causes target leakage. A reading taken after the decision causes time leakage even if it is only a weak clue.</p>
 <p>Our warehouse wants predictions for new robots on later days. Keep earlier records for training and later records for validation. A robot must stay on one side, even if its readings differ. Remove an exact copy too.</p></section>
 <section><div class="tag">02 / PANDAS</div><h2>Inspect a table with Python</h2><p>Pandas is a Python library for working with tables. A DataFrame has rows and named columns. A Series is one labelled sequence, such as a column.</p>
 ${code('import pandas as pd\nrows = {"robot": ["A", "A", "B"], "heat": [2, 2, 8]}\ndf = pd.DataFrame(rows)\nmask = df.duplicated(keep=False)\nprint(df[mask])')}
 <ol><li>import loads the library. as gives it the short name pd. Without this line Python does not know pd.</li><li>Curly braces form a dictionary. Quoted keys name columns. A colon connects each key to a list. Commas separate entries. Items at the same position make a row.</li><li>The dot finds DataFrame inside pd. Parentheses pass rows into it to construct a table.</li><li>duplicated is a method, a function attached to this table. It compares all columns. The named argument keep=False marks every copy, including the first. Without it only later copies are marked.</li><li>The mask is [True, True, False]. Square brackets select the True rows. print displays both A records. A different reading for A would need an ID check too.</li></ol></section>
 <section><div class="tag">03 / A LEARNED CENTRE</div><h2>Which rows set the reference?</h2>
 <p>Preprocessing prepares inputs before prediction. Here we subtract a learned average, called the centre. Learning even one number from validation exposes information about unseen inputs.</p>
 ${code("heat = [2, 4, 6]\ncentre = sum(heat) / len(heat)\nsignal = 5 - centre\nprint(signal >= 0)")}
 <p>The list stores three training readings. sum adds them and len counts them. Divide 12 by 3 to get the mean, 4. Subtract it from a new reading of 5 to get 1. The comparison asks whether 1 is at least zero. It prints True, a fault prediction. If 10 joins the average the centre becomes 5.5 and the same reading now predicts False.</p>
 <p>Use the training centre unchanged on later rows. Even if no decision changes, learning it from the wrong rows still breaks the evaluation.</p>${next("Evidence", "Audit the warehouse")}</section>`;
}
function evidencePage(c, { code, note, next, btn, esc, feedback }) {
  const { early, eligible } = partition(archive, valid);
  return `<section>${warning}<h2>One shift, three clocks</h2><p>Each row is a synthetic shift. The robot ID identifies a machine. Day is the shift number. A fault is 1, no fault is 0.</p>
 <ol><li>08:00 · heat is available. Predict now.</li><li>12:00 · later is a second sensor reading.</li><li>18:00 · fault is confirmed. Billing creates ticket as 10 × fault.</li></ol>
 ${table(archive, "Archive · proposed training records")}${table(valid, "Validation · new robots on days 9–12")}
 <p>Find one exact copy across tables, a different visit by a validation robot and a record from beyond the validation window. Only one shift per validation robot is scored.</p>
 <details><summary>Inspect the Pandas duplicate mask</summary>${code("data = pd.concat([archive, valid], ignore_index=True)\nmask = data.duplicated(keep=False)\nprint(data[mask])")}
 <p>concat stacks the two tables in a list. ignore_index=True numbers the combined rows from zero. The mask keeps both copies. Stars mark rows from the recorded Pandas mask, not a live Python session.</p>${table([...archive, ...valid], "Combined rows · ★ exact copy", true)}</details></section>
 <section><h2>Rebuild the training pool</h2>${code('early = archive[archive["day"] < 9]\nseen = early["robot"].isin(valid["robot"])\neligible = early[~seen]')}
 <p>Select days strictly before 9. The method isin asks for each earlier ID whether it occurs in validation. The result is a Boolean Series. The tilde ~ flips each True and False. Keep only the rows whose IDs were absent. Filtering by date alone would leave a familiar robot.</p>
 <div class="actions">${["archive", "early", "eligible"].map((x) => btn("setsplit" + x, x, c.config.startsWith(x + "/") ? "selected" : "")).join("")}</div>
 ${table({ archive, early, eligible }[configs.get(c.config).split], "Browser filter · " + configs.get(c.config).split)}
 <p>Calculate the mean heat of eligible rows only. Add their heat values and divide by the number of rows.</p>
 <div class="tally">${[
   ["copy", "Exact copy ID"],
   ["repeat", "Earlier visit ID"],
   ["future", "Future shift ID"],
   ["mean", "Eligible heat mean"],
 ]
   .map(
     ([k, t]) =>
       `<label>${t}<input data-note="${k}" value="${esc(c.notes[k] || "")}" maxlength="8"></label>`,
   )
   .join("")}</div>
 ${btn("auditRows", "Check evidence")}<p role="status" id="reconcile">${feedback}</p></section>
 <section><h2>Predict the output</h2>${code(listing(snippet(first)).join("\n"))}
 <p>train selects a table. feature names one column. fit holds the rows used to learn the mean. The method mean averages the selected Series. Subtraction and comparisons operate on every row. The double equals sign checks predictions against answers. sum counts True values. print displays the number correct.</p>
 ${note("prediction", "What count will print? Which clue could make the result misleading?")}${next("Debugger", "Trace the evaluation")}</section>`;
}
function debuggerPage(c, { btn, code, note, next, esc, speed, timer }) {
  const history = steps(c),
    s = history[c.step],
    firstUnsafe = history.slice(0, c.step + 1).find((t) => t.unsafe);
  return `<section>${warning}<h2>Follow the data</h2><p>Local browser simulation of Pandas operations. The highlighted line has just run. Select a line for a breakpoint. Numbers display up to three decimals.</p>
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference", c.trace === "fixed" ? "selected" : "") : ""}</div>
 <div class="trace">${listing(selected(c))
   .map((l, i) =>
     btn(
       "line" + (i + 1),
       (c.points.includes(i + 1) ? "● " : "  ") + (i + 1) + "  " + esc(l),
       s.line === i + 1 ? "current" : "",
       'aria-pressed="' + c.points.includes(i + 1) + '"',
     ),
   )
   .join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", c.step === 7 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", c.step === 7 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${s.line} / 8 · ${s.info}</p>${firstUnsafe ? '<p class="bad">First leak at line ' + firstUnsafe.line + " · " + ["Check dates and robot IDs.", "Check when this column exists.", "Check which rows set the centre."][firstUnsafe.line - 1] + "</p>" : ""}</div>
 ${code(
   history
     .slice(0, c.step + 1)
     .map((t) => t.name + " (" + t.type + ") · " + s.state[t.name])
     .join("\n"),
 )}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, j) => btn("jump" + j, j + 1 + " · " + t.info))
   .join("")}</details>
 ${note("diagnosis", "Which records and fields break the 08:00 rule? Why is the mean also contaminated?")}${next("Repair", "Rebuild the pipeline")}</section>`;
}
function checks(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body),
      r = audit(parse(c.body));
    return `<h3>${passed(c) ? "✓ Pipeline checks passed" : "Review failed checks"}</h3>
 ${tests.map(([ok, label]) => `<p class="${ok ? "good" : "bad"}">${ok ? "✓" : "×"} ${label}</p>`).join("")}
 <p>Stress check · change only the first validation heat from 5 to 65. It may change that prediction. It must not move the learned centre.</p>
 <p>Original · ${score(runs[0])} (recorded Pandas)<br>Edit · ${score(r)} (live browser) · centre ${fmt(r.centre)}</p>
 <p>Both count correct predictions on the same four rows. A lower score can be a more honest estimate. A high score alone cannot prove leakage.</p>`;
  } catch (e) {
    return e.message;
  }
}
function report(r) {
  return `<p>${r.training} training rows · ${r.fit} rows used for the mean<br>Shared robots · ${r.overlap.join(", ") || "none"}<br>Training on day 9 or later · ${r.late.join(", ") || "none"}</p>
 <p>Centre · ${fmt(r.centre)}<br>Predicted · ${vector(r.predictions)}<br>Observed · ${vector(valid.map((v) => v.fault))}</p>
 <p>Validation · ${score(r)}</p><div class="bar" style="width:${(100 * r.hits) / valid.length}%"></div>
 <p>Bar length is the fraction correct out of four shifts, from 0 to 100%. The browser subtracts the mean from each reading and predicts fault at zero or above. This result cannot establish future reliability.</p>`;
}
export function page(c, ui) {
  const { btn, link, next, code, note, feedback } = ui;
  switch (c.page) {
    case "Desk":
      return `<article class="hero warehouse"><div class="tag">CASE 007 &nbsp; / &nbsp; ROBOTICS</div><h1>The Apparent Genius</h1><p>A warehouse claims its robot fleet can predict every battery fault at 08:00. An engineer spotted a billing field in the model inputs. Can the score be trusted?</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section>${warning}<h2>Incident report · ${score(runs[0])}</h2><p>Recorded Pandas calculation on synthetic validation shifts. The team needs predictions for robots it has never seen, on days after training. Each right answer is worth 25 percentage points here.</p>${link("Evidence", "Inspect the archive")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(code, next);
    case "Evidence":
      return evidencePage(c, ui);
    case "Debugger":
      return debuggerPage(c, ui);
    case "Repair":
      return `<section>${warning}<h2>Repair three assignments</h2>
 <p>Choose the training rows, the input column and the table used for the mean. Your edits stay here. A JavaScript interpreter accepts these three assignments in order.</p>
 <ol><li>Assign train a DataFrame name · archive, early or eligible.</li><li>Assign feature a quoted name · "ticket", "later" or "heat".</li><li>Assign fit a table · train or pd.concat([train, valid]).</li></ol>
 ${c.mode === 0 ? "<p>Ask three questions. Is every robot new to the model? Does the feature exist by 08:00? Can a validation row influence what is learned?</p>" : ""}
 <div class="compare"><section>Original${code(snippet(first))}</section><section>${note("edit", "Your first three lines")}</section></div>
 <details><summary>Unchanged calculation</summary>${code(tail.join("\n"))}</details>
 ${btn("leakTests", "Test pipeline", "primary")} ${btn("inspect", "Trace edit")} ${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${[
   "Compare the early robot IDs with validation again.",
   "The second sensor reading arrives four hours too late.",
   "The centre must stay fixed when validation readings change.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join(
     "",
   )}${c.help === 4 ? "<h3>Verified reference</h3>" + code(listing(snippet(clean)).join("\n")) : ""}
 <div id="leakResults" role="status">${checks(c)}</div>${next("Model", "Isolate a leak")}</section>`;
    case "Model": {
      const config = configs.get(c.config),
        r = audit(config);
      return `<section>${warning}<h2>Change one factor</h2><p>Keep the same four validation rows. Try different fields or training pools. For the required comparison, set eligible and heat. Log one run using combined rows for the mean, then one using training only.</p>
 ${[
   ["split", "Training pool", splits],
   ["feature", "Input field", features],
   ["scope", "Mean learned from", scopes],
 ]
   .map(
     ([k, label, options]) =>
       `<h3>${label}</h3><div class="actions">${options.map((x) => btn("set" + k + x, x === "data" ? "Combined" : x === "train" ? "Training only" : x, config[k] === x ? "selected" : "", 'aria-pressed="' + (config[k] === x) + '"')).join("")}</div>`,
   )
   .join("")}
 <div role="status"><h3 class="${id(r) === id(clean) ? "good" : "bad"}">${id(r) === id(clean) ? "✓ Isolated evaluation" : "⚠ Contaminated evaluation"}</h3>${report(r)}</div>
 ${btn("logAudit", "Log run", "primary")}<p role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <h3>Experiment history</h3>${c.experiments
   .map((x) => {
     const t = audit(configs.get(x));
     return (
       "<p>" + x + " · centre " + fmt(t.centre) + " · " + score(t) + "</p>"
     );
   })
   .join("")}</section>
 <section><h2>Brief the shift lead</h2><p>Compare the learned means as well as the scores. These are validation runs for diagnosis. A final evaluation would require different robots and later shifts.</p>
 ${note("explanation", "Why can equal scores hide leakage? Explain the repair, its limits and your next check.")}${c.mode === 3 ? "Practice only" : btn("leakFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="leakStatus" role="status">${feedback.startsWith("Logged") ? "" : feedback}</p>${link("Repair", "Review repair")}</section>`;
    }
  }
}

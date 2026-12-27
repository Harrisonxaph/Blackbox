import data from "./matrix.json" with { type: "json" };
const { actual, predictions, reference, controls } = data;
for (const list of [actual, predictions]) Object.freeze(list);
const original = "counts[guess][truth] += 1";
const repair = "counts[truth][guess] += 1";
const names = ["TN", "FP", "FN", "TP"];
const keys = ["tn", "fp", "fn", "tp", "row0", "row1", "col0", "col1"];
const fields = [
  "True negatives",
  "False positives",
  "False negatives",
  "True positives",
  "Actual noise",
  "Actual signals",
  "Predicted noise",
  "Predicted signals",
];
export function parse(body) {
  const match =
    /^ *counts *\[ *(truth|guess|0|1) *\] *\[ *(truth|guess|0|1) *\] *(\+=|=) *([0-9]) *$/.exec(
      body,
    );
  if (!match)
    throw Error(
      "Use counts with two bracketed keys (truth, guess, 0 or 1), then += or = and one digit. Check names and brackets.",
    );
  return match.slice(1);
}
export function measures(m) {
  const a = m[0][0],
    b = m[0][1],
    c = m[1][0],
    d = m[1][1];
  return [a, b, c, d, a + b, c + d, a + c, b + d];
}
const same = (a, b) => measures(a).every((v, i) => v === measures(b)[i]);
export function replay(body, a = actual, p = predictions) {
  if (
    !Array.isArray(a) ||
    !Array.isArray(p) ||
    !a.length ||
    a.length !== p.length
  )
    throw Error("Supply nonempty paired lists.");
  if ([...a, ...p].some((v) => v !== 0 && v !== 1))
    throw Error("Invalid label. Use integers 0 and 1.");
  const [r, k, op, amount] = parse(body);
  const counts = { 0: { 0: 0, 1: 0 }, 1: { 0: 0, 1: 0 } },
    history = [];
  let i = null,
    truth = null,
    guess = null;
  function record(line, info, cell = null) {
    history.push({
      line,
      info,
      i,
      truth,
      guess,
      cell,
      counts: { 0: { ...counts[0] }, 1: { ...counts[1] } },
    });
  }
  record(
    1,
    "Create two independent rows. Each inner dictionary starts with two zeros.",
  );
  for (let j = 0; j < a.length; j++) {
    i = j;
    record(2, "Visit pair " + (i + 1) + ". Only i changes here.");
    truth = a[i];
    record(3, "Read the reviewed label at index " + i + ".");
    guess = p[i];
    record(4, "Read the prediction at the same index.");
    const values = { truth, guess, 0: 0, 1: 1 },
      row = values[r],
      column = values[k];
    const old = counts[row][column];
    counts[row][column] = (op === "+=" ? old : 0) + Number(amount);
    record(
      5,
      "counts[" +
        row +
        "][" +
        column +
        "] changes from " +
        old +
        " to " +
        counts[row][column] +
        ".",
      row * 2 + column,
    );
  }
  record(2, "No more indexes. The loop ends.");
  return history;
}
export function verify(body) {
  parse(body);
  return [
    {
      name: "Every incident update",
      actual,
      predictions,
      expected: reference.at(-1),
    },
    ...controls,
  ].map(({ name, actual: a, predictions: p, expected }, j) => {
    try {
      const history = replay(body, a, p),
        got = history.at(-1).counts;
      const ok =
        expected !== null &&
        same(got, expected) &&
        (j !== 0 ||
          history
            .filter((t) => t.line === 5)
            .every((t, i) => same(t.counts, reference[i])));
      return { name, ok, got, expected, a, p };
    } catch (e) {
      if (expected !== null) throw e;
      return { name, ok: true, got: null, expected, a, p };
    }
  });
}
export function valid(body) {
  try {
    return verify(body).every((t) => t.ok);
  } catch {
    return false;
  }
}
const tested = (c) => c.tests.at(-1)?.body === c.body && valid(c.body);
const manual = (c) =>
  measures(reference.at(-1)).every(
    (v, i) => c.notes[keys[i]]?.trim() === String(v),
  );
export function levels(c) {
  return [
    tested(c) ? 4 : 0,
    manual(c) ? 4 : 0,
    manual(c) && c.experiments.length ? 2 : 0,
    c.traced && tested(c) ? 4 : 0,
  ];
}
export function complete(c) {
  return Boolean(
    c.mode !== 3 &&
    tested(c) &&
    manual(c) &&
    c.traced === true &&
    c.experiments.length &&
    ["prediction", "diagnosis", "explanation"].every((k) => c.notes[k]?.trim()),
  );
}
const bodyFor = (c) =>
  c.trace === "broken" ? original : c.trace === "fixed" ? repair : c.body;
export const steps = (c) => replay(bodyFor(c));
export function initialize(c) {
  c.body = c.notes.edit = original;
}
export function restore(c) {
  if (
    c.notes.edit !== c.body ||
    c.experiments.some(
      (x) => !["0", "1", "2", "3", "4", "5", "6", "7"].includes(x),
    ) ||
    c.step >= steps(c).length
  )
    throw Error("Invalid matrix attempt.");
  c.done = c.done && complete(c);
}
function board(m, title, cell = null) {
  const v = measures(m);
  const td = (i) =>
    '<td class="' +
    (cell === i ? "touched" : "") +
    '">' +
    (cell === i ? "→ " : "") +
    names[i] +
    "<strong>" +
    v[i] +
    "</strong></td>";
  return `<table class="matrix"><caption>${title}</caption><thead><tr><th>Actual ↓<br>Guess →</th><th scope="col">Noise<br>0</th><th scope="col">Signal<br>1</th><th scope="col">Total</th></tr></thead><tbody>${[0, 1].map((i) => `<tr><th scope="row">${i ? "Signal" : "Noise"} ${i}</th>${td(i * 2)}${td(i * 2 + 1)}<td>${v[i + 4]}</td></tr>`).join("")}<tr><th scope="row">Total</th><td>${v[6]}</td><td>${v[7]}</td><td>${v[4] + v[5]}</td></tr></tbody></table>`;
}
const readBoard =
  "<p>Rows are reviewed labels. Columns are AI guesses. Each pair adds one to a cell. Totals add across or down. The diagonal (TN and TP) counts agreements. A correct grand total can hide misplaced errors.</p>";
function source(body) {
  return [
    "counts = {0: {0: 0, 1: 0}, 1: {0: 0, 1: 0}}",
    "for i in range(len(actual)):",
    "    truth = actual[i]",
    "    guess = predictions[i]",
    "    " + body,
  ];
}
export function contributors(index) {
  return actual.flatMap((x, i) => {
    const y = predictions[i];
    return [2 * x + y, 4 + x, 6 + y].includes(index) ? [i] : [];
  });
}
function inspectPairs(c, btn) {
  const selected = c.notes.filter;
  const index = fields.indexOf(selected);
  const matches = contributors(index);
  return `<details ${index >= 0 ? "open" : ""}><summary>Trace a total back to its recordings</summary>
 <p>Pick a cell or margin. The browser filters the original pairs by their labels, independently of the reported matrix.</p>
 <div class="actions">${fields.map((name, i) => btn("filter" + i, name, index === i ? "selected" : "", "aria-pressed=" + (index === i))).join("")}</div>
 <p role="status">${index < 0 ? "" : fields[index] + " · " + matches.length + " recordings · indexes " + matches.join(", ")}</p></details>`;
}
function lesson(code, next) {
  return `<section><div class="tag">01 / NAMED COUNTERS</div><h2>Look up a value by its key</h2><p>A dictionary is a set of labelled entries. A key is the label you use to find a value. Unlike list positions, keys can be words.</p>${code('hits = {"red": 0, "blue": 0}\ncolour = "blue"\nhits[colour] += 1\nprint(hits["blue"])')}<ol><li>= stores a dictionary in hits. Curly braces group entries. Each colon connects a key to its value. A comma separates entries. Quotes make text, called a string.</li><li>Save the word blue in colour. Choose red instead to update a different entry.</li><li>Square brackets look up that key. += 1 adds one to its stored integer. Plain = 1 would erase previous hits.</li><li>Parentheses pass the selected value to print. It displays 1. Without this call the change stays in memory.</li></ol>
 <details><summary>What if a key is missing?</summary>${code('hits = {"red": 0}\nif "blue" not in hits:\n    hits["blue"] = 0\nhits["blue"] += 1')}<p>The first line has no blue entry. Reading it immediately raises KeyError. The second asks whether the key is absent. The colon starts a block. Four spaces place the initial assignment inside that check so existing values survive. The last line adds one either way. Only create known categories. Reject a stray label like 2 in a binary dataset.</p></details></section>
 <section><div class="tag">02 / TWO KEYS</div><h2>A dictionary inside another</h2>${code("bins = {0: {0: 0, 1: 0}, 1: {0: 0, 1: 0}}\nrow = 1\ncolumn = 0\nbins[row][column] += 1\nprint(bins[1][0])")}<p>Line 1 builds two rows. Each contains a separate dictionary with keys 0 and 1. These keys are integers, so leave off the quotes. Lines 2 and 3 choose the second row and first column. Line 4 opens the row first and updates the entry inside. Line 5 displays 1. Reverse the keys on line 4 and this print would show 0.</p>
 ${board({ 0: { 0: 0, 1: 0 }, 1: { 0: 1, 1: 0 } }, "Worked example · one missed signal")}
 ${readBoard}<p>Positive means signal (1), negative means noise (0). A true positive (TP) finds a signal. A true negative (TN) correctly ignores noise. A false positive (FP) calls noise a signal. A false negative (FN) misses a signal. Here the only actual signal was called noise, so FN is 1. Add FN + TP to find the actual signal total. Add FP + TP to find the predicted signal total. This table is called a confusion matrix.</p>${next("Evidence", "Check the transmissions")}</section>`;
}
function results(c) {
  if (c.body !== c.tests.at(-1)?.body) return "";
  try {
    const rows = verify(c.body);
    const list = (m) => (m ? measures(m).slice(0, 4).join(", ") : "Rejected");
    return `<h3>${tested(c) ? "✓ Matrix checks passed" : "Review failed checks"}</h3><p>Browser counts vs recorded Python controls in TN, FP, FN, TP order. The shared input guard rejects bad data before counting.</p>${rows.map((t) => `<details><summary class="${t.ok ? "good" : "bad"}">${t.ok ? "✓" : "×"} ${t.name}</summary><p>Actual [${t.a}] · Guesses [${t.p}]</p><p>Expected ${list(t.expected)} · Got ${list(t.got)}</p></details>`).join("")}
 <div class="compare">${board(data.original.at(-1), "Original · recorded Python")}${board(rows[0].got, "Edit · live browser")}</div>${readBoard}`;
  } catch (e) {
    return e.message;
  }
}
export function matrixPage(
  c,
  { btn, link, next, code, note, esc, timer, speed, feedback },
) {
  const tag =
    '<div class="tag">CASE 004 &nbsp; / &nbsp; DEEP SPACE RELAY</div>';
  const lists =
    "actual = [" +
    actual.join(", ") +
    "]\npredictions = [" +
    predictions.join(", ") +
    "]";
  switch (c.page) {
    case "Desk":
      return `<article class="hero relay">${tag}<h1>Evidence Matrix</h1><p>Relay Orion reports two false alarms and one missed signal. The listening team logged two misses. All eight transmissions are accounted for. Where did the counts go?</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Intercept report</h2>${board(data.original.at(-1), "Reported counts · recorded Python on synthetic pairs")}${readBoard}<p>1 means signal. 0 means noise. FP is a false alarm and FN is a miss. TP and TN are correct signal and noise decisions.</p>${link("Evidence", "Review raw pairs")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(code, next);
    case "Evidence":
      return `<section>${tag}<h2>Audit eight transmissions</h2><p>One row per synthetic recording. Actual is the reviewed label, guess is the original model output. Use 1 for signal and 0 for noise. Count each pair once, then check the totals independently.</p>
 <table><caption>Frozen evidence · indexed from zero</caption><thead><tr><th>Index</th><th>Actual</th><th>Guess</th></tr></thead><tbody>${actual.map((x, i) => "<tr><td>" + i + "</td><td>" + x + "</td><td>" + predictions[i] + "</td></tr>").join("")}</tbody></table>
 <h3>Rebuild the four cells</h3>${c.mode === 0 ? "<p>For index 0 the reviewer and AI both say noise. Put one mark in TN. Repeat for the other seven pairs. Count actual labels separately to check the rows.</p>" : ""}<div class="tally">${fields.map((label, i) => `<label>${label} ${i < 4 ? "(" + names[i] + ")" : ""}<input data-note="${keys[i]}" inputmode="numeric" maxlength="2" value="${esc(c.notes[keys[i]] || "")}"></label>`).join("")}</div>
 ${btn("reconcile", "Check counts")} <span role="status" id="reconcile">${feedback}</span><p>Both row totals must add to eight. Both column totals must also add to eight. A category with no examples still needs a zero.</p>${inspectPairs(c, btn)}</section>
 <section><h2>Predict the next update</h2>${code(lists + "\n" + source(original).join("\n"))}<p>len counts the labels. range gives indexes 0 through 7 to i. Each indented line runs once per visit. The two lists stay in the same order.</p>${note("prediction", "At index 1, which cell will this program change? Which should change?")}${next("Debugger", "Follow the keys")}</section>`;
    case "Debugger": {
      const history = steps(c),
        v = history[c.step],
        first = history.findIndex(
          (t) => t.line === 5 && !same(t.counts, reference[t.i]),
        );
      return `<section>${tag}<h2>Trace the nested dictionary</h2><p>Browser simulation · highlighted line just ran. Choose a line to pause after it runs.</p>${c.mode === 0 ? "<p>Watch the first two updates. If both keys have the same value, changing their order has no effect. Look for an unequal pair.</p>" : ""}
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference", c.trace === "fixed" ? "selected" : "") : ""}</div>
 ${code(lists)}<div class="trace">${source(bodyFor(c))
   .map((l, i) =>
     btn(
       "line" + (i + 1),
       (c.points.includes(i + 1) ? "● " : "  ") + (i + 1) + "  " + esc(l),
       v.line === i + 1 ? "current" : "",
       'aria-pressed="' + c.points.includes(i + 1) + '"',
     ),
   )
   .join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", c.step === history.length - 1 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", c.step === history.length - 1 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${c.step + 1} / ${history.length} · ${v.info}</p>${first >= 0 && c.step >= first ? '<p class="bad">First divergence at index ' + history[first].i + " · the cell differs from the Python reference.</p>" : ""}</div>
 ${code(["i", "truth", "guess"].map((k) => k + " (int) " + (history[c.step - 1]?.[k] ?? "—") + " → " + (v[k] ?? "—")).join("\n") + "\ncounts (dict) · outer keys 0, 1\n" + [0, 1].map((r) => "  " + r + " → {0: " + v.counts[r][0] + ", 1: " + v.counts[r][1] + "}").join("\n"))}
 ${board(v.counts, "Running counts · arrow marks the updated cell", v.cell)}${readBoard}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, j) => btn("jump" + j, j + 1 + " · " + t.info))
   .join("")}</details>
 ${note("diagnosis", "Why can the grand total be right while the errors are wrong?")}${next("Repair", "Repair the update")}</section>`;
    }
    case "Repair":
      return `<section>${tag}<h2>Repair one instruction</h2><p>Keep both lists fixed. Edit the final instruction only. Indentation is supplied. The JavaScript interpreter accepts counts with two keys (truth, guess, 0 or 1) and += or = followed by one digit.</p>${code(source(original).join("\n"))}${note("edit", "Your update inside the loop")}
 ${btn("matrixTests", "Test update", "primary")} ${btn("inspect", "Trace edit")} ${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${[
   "Compare the two unequal labels at index 1.",
   "The first key selects a row. Check what the row heading promises.",
   "Put the observed label first and the predicted label second. Preserve the running count.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join(
     "",
   )}${c.help === 4 ? "<h3>Verified reference</h3>" + code(source(repair).join("\n")) : ""}
 <div id="matrixResults" role="status">${results(c)}</div>${next("Model", "Run a controlled experiment")}</section>`;
    case "Model": {
      const last = c.experiments.at(-1);
      return `<section>${tag}<h2>Change one prediction</h2><p>Use the required row and column convention here, independent of your edit. Choose one index to reverse its guess in a fresh copy. The actual row stays fixed. One count should move between columns.</p>${code(lists)}
 <div class="actions">${predictions.map((v, i) => btn("reverse" + i, "Flip " + i, last === String(i) ? "selected" : "")).join("")}</div>
 ${last !== undefined ? '<p role="status">Index ' + last + " · " + predictions[last] + " → " + (1 - predictions[last]) + '</p><div class="compare">' + board(reference.at(-1), "Before · recorded Python") + board(experiment(+last), "After · browser calculation") + "</div>" + readBoard : ""}
 <details><summary>Trial history</summary>${c.experiments.map((x) => "<p>Index " + x + " · TN, FP, FN, TP = " + measures(experiment(+x)).slice(0, 4).join(", ") + "</p>").join("")}</details></section>
 <section><h2>Brief the listening team</h2><p>Each false alarm consumes review time. A missed distress signal could delay rescue. Counts alone give no cost for either consequence. Eight synthetic recordings cannot establish future performance.</p>
 ${note("explanation", "What changed after the repair? Explain the trial and what else you need to price these errors.")}${c.mode === 3 ? "Practice only" : btn("matrixFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p role="status" id="matrixStatus">${feedback}</p>${link("Repair", "Review update")}</section>`;
    }
  }
}
function experiment(index) {
  return replay(
    repair,
    actual,
    predictions.map((x, i) => (i === index ? 1 - x : x)),
  ).at(-1).counts;
}
export function action(c, a) {
  if (/^filter[0-7]$/.test(a)) {
    c.notes.filter = fields[Number(a.at(-1))];
    c.support = true;
    return "";
  }
  if (a === "reconcile") {
    const mismatch = measures(reference.at(-1)).findIndex(
      (x, i) => c.notes[keys[i]]?.trim() !== String(x),
    );
    return mismatch < 0
      ? "✓ All eight counts agree."
      : "Revisit " +
          fields[mismatch].toLowerCase() +
          ". Check the actual label first.";
  }
  if (a === "matrixTests") {
    c.tests.push({ body: c.body, help: c.help, ok: valid(c.body) });
    return "";
  }
  if (/^reverse[0-7]$/.test(a)) {
    c.experiments.push(a.at(-1));
    return "";
  }
  if (a === "matrixFinish") {
    c.done = complete(c);
    if (c.done) return "✓ Case saved. Written reasoning awaits review.";
    if (!manual(c))
      return "Check all four cells and totals in Evidence Laboratory.";
    if (!c.notes.prediction?.trim())
      return "Record your prediction in Evidence Laboratory.";
    if (!c.traced || !c.notes.diagnosis?.trim())
      return "Trace the original through the first disagreement, then write a diagnosis.";
    if (!tested(c)) return "Test your current repair successfully.";
    return "Flip one prediction and explain its consequences.";
  }
}

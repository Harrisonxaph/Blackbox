import data from "./pipeline.json" with { type: "json" };
const { training, packets, model, actual, controls } = data;
for (const rows of [training, packets]) {
  rows.forEach(Object.freeze);
  Object.freeze(rows);
}
const original =
  "height = height_cm\nrow = np.array([[height, speed]])\nscaled = row";
const repair =
  "height = height_cm / 100\nrow = np.array([[speed, height]])\nscaled = (row - low) / span";
const names = ["speed", "height"];
const units = ["m/s", "m"];
const fmt = (x) => String(+x.toFixed(5));
const vector = (xs) => "[" + xs.map(fmt).join(", ") + "]";
const same = (a, b) =>
  a.length === b.length && a.every((x, j) => Math.abs(x - b[j]) < 1e-8);
function validate(rows) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some((r) => !Array.isArray(r) || r.length !== 2)
  )
    throw Error(
      "Shape error · supply one or more rows with exactly two columns.",
    );
  if (rows.some((r) => !Number.isFinite(r[0]) || !Number.isFinite(r[1])))
    throw Error(
      "Missing or invalid reading · both entries must be finite numbers. Request a fresh packet.",
    );
}
export function fit(rows) {
  validate(rows);
  const columns = [0, 1].map((j) => rows.map((r) => r[j]));
  const low = columns.map((xs) => Math.min(...xs)),
    span = columns.map((xs, i) => Math.max(...xs) - low[i]);
  if (span.includes(0))
    throw Error(
      "Zero range · a constant feature gives a zero divisor. Stop and review the training data.",
    );
  return { low, span };
}
const stats = fit(training);
export function normalize(rows, fields = names, labels = units) {
  validate(rows);
  if (
    ![fields, labels].every((a) => Array.isArray(a) && a.length === 2) ||
    fields[0] !== "speed" ||
    fields[1] !== "height"
  )
    throw Error("Schema error · expected speed first and height second.");
  if (labels[0] !== "m/s" || labels[1] !== "m")
    throw Error(
      "Unit error · convert speed to m/s and height to m before scaling.",
    );
  return rows.map((row) =>
    row.map((x, j) => (x - stats.low[j]) / stats.span[j]),
  );
}
export function errors(p, y) {
  if (
    !Array.isArray(p) ||
    !Array.isArray(y) ||
    !p.length ||
    p.length !== y.length ||
    ![...p, ...y].every(Number.isFinite)
  )
    throw Error("Use matching nonempty lists of finite values.");
  const diff = p.map((v, i) => v - y[i]);
  const average = (f) => diff.reduce((s, v) => s + f(v), 0) / diff.length;
  return { diff, mae: average(Math.abs), mse: average((x) => x * x) };
}
export function parse(body) {
  const lines = body.trimEnd().split("\n");
  const h = /^height *= *height_cm *(?:\/ *(100|10|1))? *$/.exec(lines[0]);
  if (!h)
    throw Error(
      "Line 1 · assign height from height_cm. You may divide by 1, 10 or 100.",
    );
  const row =
    /^row *= *np\.array\( *\[ *\[ *(height|speed) *, *(height|speed) *\] *\] *\) *$/.exec(
      lines[1],
    );
  if (!row)
    throw Error(
      "Line 2 · use row = np.array([[a, b]]) with height and speed. Two bracket pairs create one row.",
    );
  const scale = /^scaled *= *(row|\( *row *- *low *\) *\/ *span) *$/.exec(
    lines[2],
  );
  if (!scale || lines.length !== 3)
    throw Error(
      "Line 3 · assign scaled either row or (row - low) / span. Use exactly three lines.",
    );
  return {
    divisor: Number(h[1] ?? 1),
    fields: row.slice(1),
    scale: scale[1] !== "row",
  };
}
// The sandbox deliberately allows broken transforms so the incident is observable.
// The separate production-style schema guard must pass before credit is given.
export function processPacket(packet, config) {
  validate([packet]);
  const [height_cm, speed] = packet,
    height = height_cm / config.divisor;
  const row = config.fields.map((k) => ({ height, speed })[k]);
  const scaled = config.scale
    ? row.map((v, j) => (v - stats.low[j]) / stats.span[j])
    : row.slice();
  const [bias, w0, w1] = model.weights;
  return {
    height,
    row,
    scaled,
    output: bias + w0 * scaled[0] + w1 * scaled[1],
  };
}
function batch(config) {
  const records = packets.map((p) => processPacket(p, config));
  const output = records.map((t) => t.output);
  return { records, output, ...errors(output, actual) };
}
export function verify(body) {
  const config = parse(body),
    r = batch(config),
    reference = controls.at(-1);
  let schema = true;
  try {
    normalize([r.records[0].row], config.fields, [
      "m/s",
      config.divisor === 100 ? "m" : "unconverted",
    ]);
  } catch {
    schema = false;
  }
  const parity = training.every(([s, h]) =>
    same(processPacket([h * 100, s], config).scaled, normalize([[s, h]])[0]),
  );
  return [
    [schema, "Feature names, order and units agree with training"],
    [
      config.scale &&
        same(stats.low, model.low) &&
        same(stats.span, model.span),
      "Reuse training minima and ranges",
    ],
    [parity, "Equivalent centimetre packets reproduce every training input"],
    [
      r.records.every((t, i) => same(t.scaled, reference.scaled[i])),
      "Four new rows match NumPy after scaling",
    ],
    [
      same(r.output, reference.output),
      "Fuel estimates match the reference model",
    ],
  ];
}
const selected = (c) =>
  c.trace === "broken" ? original : c.trace === "fixed" ? repair : c.body;
const source = (body) => [
  "height_cm = " + packets[0][0],
  "speed = " + packets[0][1],
  ...body.split("\n"),
  "fuel = 2 + 4 * scaled[0, 0] + 8 * scaled[0, 1]",
  "print(fuel)",
];
export function steps(c) {
  const config = parse(selected(c)),
    t = processPacket(packets[0], config);
  const state = {},
    history = [];
  function save(name, value, type, info, wrong = false) {
    state[name] = value;
    history.push({
      line: history.length + 1,
      info,
      name,
      type,
      state: { ...state },
      wrong,
      output: name === "Output" ? value : null,
    });
  }
  save(
    "height_cm",
    String(packets[0][0]),
    "int",
    "Read packet height in centimetres.",
  );
  save(
    "speed",
    String(packets[0][1]),
    "int",
    "Read descent speed in metres per second.",
  );
  const decimal = selected(c).split("\n")[0].includes("/");
  save(
    "height",
    fmt(t.height),
    decimal ? "float" : "int",
    "Prepare the height for the model.",
    config.divisor !== 100,
  );
  save(
    "row",
    "[" + vector(t.row) + "]",
    "ndarray (1, 2)",
    "Build a two-dimensional array. Verify which feature occupies each column.",
    config.fields.join() !== names.join(),
  );
  save(
    "scaled",
    "[" + vector(t.scaled) + "]",
    "ndarray (1, 2)",
    config.scale
      ? "Subtract each training minimum and divide by its range."
      : "Pass through raw numbers without scaling.",
    !config.scale,
  );
  save(
    "fuel",
    fmt(t.output),
    "NumPy scalar",
    "Multiply both entries by their fitted weights and add the base amount.",
  );
  save(
    "Output",
    fmt(t.output) +
      (((decimal && config.fields.includes("height")) || config.scale) &&
      Number.isInteger(t.output)
        ? ".0"
        : ""),
    "text",
    "Print the estimated kilograms. A number can look valid even when inputs were wrong.",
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
const answers = [
  ["metres", 300],
  ["speedShare", 0.25],
  ["heightShare", 0.5],
  ["mae", 2.5],
  ["mse", 13],
];
const mistake = (c, subset = answers) =>
  subset.find(
    ([k, v]) =>
      !/^\d*\.?\d+$/.test(c.notes[k]?.trim()) || Number(c.notes[k]) !== v,
  );
const compared = (c) =>
  ["000", "100", "110", "111"].every((x) => c.experiments.includes(x));
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  const wrong = mistake(c);
  if (wrong)
    return ["mae", "mse"].includes(wrong[0])
      ? "Check your error calculations in Model Inspector."
      : "Check your readings in Evidence Laboratory.";
  if (!c.notes.prediction?.trim())
    return "Record your prediction in Evidence Laboratory.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original through print and record the diagnosis.";
  if (!passed(c)) return "Test the current repair successfully.";
  if (!compared(c))
    return "Log the original, then add conversion, order and scaling one at a time.";
  if (!c.notes.explanation?.trim())
    return "Explain why the repair works and how the large error affects the metrics.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  !mistake(c) ? 4 : 0,
  compared(c) && passed(c) ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.config = "000";
  c.probe = 0;
}
const probes = [
  ["Valid row", () => normalize([[10, 400]])],
  ["Flat array", () => normalize([10, 400])],
  ["Missing speed", () => normalize([[null, 400]])],
  ["Reversed names", () => normalize([[400, 10]], ["height", "speed"])],
  ["Wrong unit", () => normalize([[10, 40000]], names, ["m/s", "cm"])],
  [
    "Constant feature",
    () =>
      fit([
        [5, 100],
        [5, 200],
      ]),
  ],
];
export function restore(c) {
  if (
    ![c.config, ...c.experiments].every(
      (x) => typeof x === "string" && /^[01]{3}$/.test(x),
    ) ||
    !Number.isInteger(c.probe) ||
    !probes[c.probe] ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length
  )
    throw Error("Invalid pipeline attempt.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "calibrate") {
    const bad = mistake(c)?.[0];
    return (
      {
        metres: "How many sets of 100 cm fit in the height?",
        speedShare: "Subtract 0 and divide by 20.",
        heightShare: "Subtract 100 before dividing by 400.",
      }[bad] || "✓ All three values agree."
    );
  }
  if (/^probe[0-5]$/.test(a)) {
    c.probe = Number(a.at(-1));
    return "";
  }
  if (a === "pipeTests") {
    let ok = false;
    try {
      ok = verify(c.body).every((t) => t[0]);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (/^toggle[012]$/.test(a)) {
    const bits = c.config.split(""),
      i = Number(a.at(-1));
    bits[i] = bits[i] === "0" ? "1" : "0";
    c.config = bits.join("");
    return "";
  }
  if (a === "logPipe") {
    if (!c.experiments.includes(c.config)) c.experiments.push(c.config);
    return "Logged " + describe(c.config);
  }
  if (a === "checkErrors") {
    const missing = mistake(c, answers.slice(3));
    return missing
      ? "Math · " +
          (missing[0] === "mae"
            ? "Add the magnitudes, then divide by four."
            : "Square each error first, then divide the sum by four.")
      : "Math ✓ MAE = (1 + 1 + 1 + 7) ÷ 4 = 2.5 kg. MSE = (1 + 1 + 1 + 49) ÷ 4 = 13 kg².";
  }
  if (a === "pipeFinish") {
    const reason = remaining(c);
    c.done = !reason;
    return reason || "✓ Case saved. Written reasoning awaits review.";
  }
}
const switches = ["Convert cm", "Speed first", "Scale inputs"];
const describe = (bits) =>
  switches.filter((_, i) => bits[i] === "1").join(" + ") || "Original";
const experiment = (bits) =>
  batch({
    divisor: bits[0] === "1" ? 100 : 1,
    fields: bits[1] === "1" ? names : ["height", "speed"],
    scale: bits[2] === "1",
  });
function lesson(code, next) {
  return `<section><div class="tag">01 / NUMBERS IN ROWS</div><h2>One reading or one row?</h2><p>NumPy is a Python library for calculations on arrays. An array holds values in a regular arrangement. Each row describes an example. Each column holds one feature, a measurement the model uses.</p>
 ${code("import numpy as np\nflat = np.array([4, 9])\nrow = np.array([[4, 9]])\nprint(row.shape)")}
 <ol><li>import loads the library. as gives it the short name np. A dot finds a tool inside it.</li><li>array turns a list of integers into an array. This flat list has shape (2,), a single dimension with two entries. The comma marks a one-item tuple, an ordered group of sizes.</li><li>Extra brackets place that list inside a list of rows. The shape becomes (1, 2), one row and two columns.</li><li>shape is an attribute, a stored property. Read it without calling it. print displays (1, 2). The shape alone cannot tell you the column order or units.</li></ol>
 <details><summary>Two Python mistakes to reproduce</summary>
 ${code('height = "300"\nunit = 100\nprint(height / unit)')}<p>Quotes make height text. unit is an integer. Python raises TypeError before printing because text cannot be divided by an integer. Remove the quotes for numeric input.</p>
 ${code("values = [4, 9]\nfirst = values[0]\nprint(values.mean())")}<p>Line 1 creates an ordinary list. Index 0 selects 4. A list has no mean method, so the final call raises AttributeError. Use sum(values) / len(values) on a nonempty list, or convert to a NumPy array before calling mean().</p></details></section>
 <section><div class="tag">02 / ONE SHARED SCALE</div><h2>Compare distances along a range</h2><p>Place 15 on a ruler from 10 to 30. It sits 5 units above the start, one quarter of the 20-unit length.</p>
 <div class="ruler"><span></span></div><p>10 → 15 → 30 · the filled quarter measures distance from the minimum. This illustration describes one value, not model accuracy.</p>
 ${code("low = 10\nspan = 30 - low\nvalue = 15\nscaled = (value - low) / span\nprint(scaled)")}
 <p>Store the training minimum. Subtract it from the maximum to get the range. Store the new value. Parentheses force subtraction before division. Without them the division happens first. The last line prints 0.25. For arrays, NumPy repeats this calculation separately for each column.</p>
 <p>Min–max normalisation = (value − training minimum) ÷ training range. A constant column has zero variance and zero range. Stop before dividing by zero. A missing reading is unknown, even when zero is a valid measurement.</p></section>
 <section><div class="tag">03 / SIZE OF AN ERROR</div><h2>How far off was the estimate?</h2>
 <p>Suppose two predictions miss by −1 and +3 kg. Adding signed errors can hide mistakes. Absolute values ignore the sign. Squares also ignore it and give large misses more weight.</p>
 ${code("errors = np.array([-1, 3])\nabsolute = np.abs(errors)\nmae = absolute.mean()\nsquared = errors ** 2\nmse = squared.mean()")}
 <p>Using the earlier import, line 1 stores two signed errors. abs gives [1, 3]. The method mean() adds the entries and divides by their count. Mean absolute error (MAE) = (1 + 3) ÷ 2 = 2 kg.</p><p>** 2 multiplies each error by itself. Mean squared error (MSE) = (1 + 9) ÷ 2 = 5 kg². The final line stores that average. Compare each metric with its own baseline because the units differ.</p>${next("Evidence", "Inspect telemetry")}</section>`;
}
function inputs(items, c, esc) {
  return (
    '<div class="tally">' +
    items
      .map(
        ([k, label]) =>
          `<label>${label}<input inputmode="decimal" maxlength="10" data-note="${k}" value="${esc(c.notes[k] || "")}"></label>`,
      )
      .join("") +
    "</div>"
  );
}
function evidence(c, { code, btn, esc, note, next, feedback }) {
  let result;
  try {
    result = "Accepted · scaled row " + vector(probes[c.probe][1]()[0]);
  } catch (e) {
    result = e.message;
  }
  return `<section><div class="tag">TRAINING / NUMPY</div><h2>Read the model’s input contract</h2><p>The lander predicts remaining fuel use in kilograms. It learned from synthetic descents. Inference means using the fitted model on a new descent. Both stages need the same column names, units and order.</p>
 <table><caption>Original training data · shape (5, 2) before the fuel label</caption><thead><tr><th>Speed m/s</th><th>Height m</th><th>Fuel kg</th></tr></thead><tbody>${training.map(([s, h], i) => "<tr><td>" + s + "</td><td>" + h + "</td><td>" + data.fuel[i] + "</td></tr>").join("")}</tbody></table>
 ${code("low = train.min(axis=0)\nhigh = train.max(axis=0)\nspan = high - low\nscaled = (train - low) / span")}
 <p>train is the two-column NumPy array. min and max find the smallest and largest values. The named argument axis=0 looks down rows, leaving one result per column. Line 3 subtracts the minima. The final line uses those same two arrays for every row. Save low and span for inference. Recomputing them from one new row would give zero ranges.</p>
 ${code("low  = " + vector(stats.low) + "\nspan = " + vector(stats.span))}
 <details><summary>How the model learned its weights</summary><p>NumPy’s least-squares function, np.linalg.lstsq, chose a base and two multipliers to minimise the sum of squared training errors. Its inputs were a column of ones for the base, the scaled features and the fuel labels. The fitted weights are ${vector(model.weights)}. These exact synthetic examples fit a line in each feature. Real landings need more evidence.</p></details></section>
 <section><div class="tag">INFERENCE / PACKET 01</div><h2>What changed?</h2>
 ${code(source(original).slice(0, 2).join("\n"))}
 <p>The new sensor sends height first in centimetres, then speed in metres per second. There are 100 centimetres in a metre. Prepare a single row for the existing model.</p>
 ${inputs(
   [
     ["metres", "Height in metres"],
     ["speedShare", "Scaled speed"],
     ["heightShare", "Scaled height"],
   ],
   c,
   esc,
 )}
 ${btn("calibrate", "Check readings")}<p role="status" id="reconcile">${feedback}</p>
 <h3>Try the input guard</h3><p>Each probe runs a browser check before prediction. Valid input requires one or more complete rows in the expected units and order.</p>
 <div class="actions">${probes.map(([label], i) => btn("probe" + i, label, c.probe === i ? "selected" : "", 'aria-pressed="' + (c.probe === i) + '"')).join("")}</div>
 ${code(["[[10, 400]] · m/s, m", "[10, 400] · shape (2,)", "[[None, 400]] · no speed", "[[400, 10]] · height, speed", "[[10, 40000]] · m/s, cm", "[[5, 100], [5, 200]] · fixed speed"][c.probe])}
 <p role="status">${result}</p></section>
 <section><h2>Predict the old output</h2>${code(source(original).join("\n"))}
 <p>In scaled[0, 0] the first zero chooses the first row and the second zero chooses its first column. The comma separates these positions. scaled[0, 1] selects the second column. Multiply each by its weight, then add the base of 2. print shows the estimated kilograms.</p>
 ${c.mode === 0 ? "<p>Trace the numbers exactly as written. Check what the name scaled actually holds.</p>" : ""}
 ${note("prediction", "What will print? Why might Python accept this packet?")}${next("Debugger", "Follow the two columns")}</section>`;
}
function debuggerPage(c, { btn, code, esc, note, next, speed, timer }) {
  const history = steps(c),
    s = history[c.step],
    first = history.slice(0, c.step + 1).find((t) => t.wrong);
  return `<section><h2>Trace packet 01</h2><p>Browser simulation of NumPy operations. The highlighted line has just run. Choose a line to pause after it runs. The incident bypassed the input guard.</p>
 ${code("low = " + vector(stats.low) + "\nspan = " + vector(stats.span))}
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference", c.trace === "fixed" ? "selected" : "") : ""}</div>
 <div class="trace">${source(selected(c))
   .map((l, i) =>
     btn(
       "line" + (i + 1),
       (c.points.includes(i + 1) ? "● " : "  ") + (i + 1) + "  " + esc(l),
       s.line === i + 1 ? "current" : "",
       'aria-pressed="' + c.points.includes(i + 1) + '"',
     ),
   )
   .join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", c.step === 6 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", c.step === 6 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <div role="status"><p>Step ${s.line} / 7 · ${s.info}</p>${first ? '<p class="bad">First divergence at line ' + first.line + " · " + ["Check the height unit.", "Check which feature goes first.", "Check the training scale."][first.line - 3] + "</p>" : ""}</div>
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
 ${note("diagnosis", "Which three assumptions changed? Why is checking shape alone insufficient?")}${next("Repair", "Repair the adapter")}</section>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body),
      r = batch(parse(c.body));
    return `<h3>${passed(c) ? "✓ Pipeline checks passed" : "Review failed checks"}</h3>
 ${tests.map(([ok, label]) => '<p class="' + (ok ? "good" : "bad") + '">' + (ok ? "✓" : "×") + " " + label + "</p>").join("")}
 <p>First packet · recorded original ${controls[0].output[0]} kg → browser edit ${fmt(r.output[0])} kg. The observed value is 8 kg. Matching the reference verifies the adapter, not perfect predictions.</p>
 <details><summary>Four validation packets</summary><table><caption>Fuel estimates in kg</caption><thead><tr><th>cm</th><th>m/s</th><th>Edit</th><th>Observed</th></tr></thead><tbody>${packets.map(([h, s], i) => "<tr><td>" + h + "</td><td>" + s + "</td><td>" + fmt(r.output[i]) + "</td><td>" + actual[i] + "</td></tr>").join("")}</tbody></table></details>`;
  } catch (e) {
    return e.message;
  }
}
function inspector(c, { btn, esc, note, feedback, link, code }) {
  const r = experiment(c.config),
    base = experiment("111"),
    changed = actual.slice();
  changed[3] = 21;
  const stress = errors(base.output, changed);
  return `<section><div class="tag">CONTROLLED EXPERIMENT</div><h2>Isolate each change</h2><p>Start with every switch off. Log that run. Turn on conversion, then order, then scaling. Log after each change. These browser experiments keep the same fitted weights and four validation packets.</p>
 <div class="actions">${switches.map((t, i) => btn("toggle" + i, t + (c.config[i] === "1" ? " · on" : " · off"), c.config[i] === "1" ? "selected" : "", 'aria-pressed="' + (c.config[i] === "1") + '"')).join("")}</div>
 <div role="status">${code("First input · " + vector(r.records[0].scaled) + "\nEstimates (kg) · " + vector(r.output) + "\nObserved (kg) · " + vector(actual))}<p>MAE · ${fmt(r.mae)} kg<br>MSE · ${fmt(r.mse)} kg²</p></div>
 ${btn("logPipe", "Log run", "primary")}<p role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <h3>Run history</h3>${c.experiments.map((x) => "<p>" + describe(x) + " · MAE " + fmt(experiment(x).mae) + " kg</p>").join("")}</section>
 <section><h2>Stress test one outlier</h2><p>Use the verified model inputs for this separate exercise. Hold predictions fixed. Change just the last observed fuel use from 15 to 21 kg. That makes one error unusually large. The original evidence is unchanged.</p>
 ${code("Estimates · " + vector(base.output) + "\nOriginal · " + vector(actual) + "\nChanged · " + vector(changed) + "\nNew errors · " + vector(stress.diff))}
 <p>Baseline MAE = ${base.mae} kg. Baseline MSE = ${base.mse} kg². For the changed readings, average the four absolute errors, then average the four squared errors.</p>
 ${inputs(
   [
     ["mae", "Changed MAE (kg)"],
     ["mse", "Changed MSE (kg²)"],
   ],
   c,
   esc,
 )}
 ${btn("checkErrors", "Check errors")}<p id="reconcile" role="status">${feedback.startsWith("Math") ? feedback : ""}</p>
 ${note("explanation", "Why did MSE respond more strongly? What would you check before trusting another landing?")}
 ${c.mode === 3 ? "Practice only" : btn("pipeFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="pipeStatus" role="status">${feedback.startsWith("Logged") || feedback.startsWith("Math") ? "" : feedback}</p>${link("Repair", "Review repair")}</section>`;
}
export function page(c, ui) {
  const { link, next } = ui;
  switch (c.page) {
    case "Desk":
      return `<article class="hero lunar"><div class="tag">CASE 008 &nbsp; / &nbsp; LUNAR DESCENT</div><h1>The Broken Pipeline</h1><p>A new telemetry feed sends the lander’s fuel estimate soaring to ${controls[0].output[0].toLocaleString("en-US")} kg. The training team says the model hasn’t changed. What happened between sensor and prediction?</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Descent log · packet 01</h2><p>Sensor · ${packets[0][0].toLocaleString("en-US")} cm above the surface at ${packets[0][1]} m/s<br>Predicted fuel · ${controls[0].output[0].toLocaleString("en-US")} kg<br>Observed fuel · ${actual[0]} kg</p><p>Recorded NumPy calculation on fictional training and validation data. No exception was raised. Inspect the input pipeline, the steps that turn sensor readings into model inputs.</p>${link("Evidence", "Inspect telemetry")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui.code, next);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger":
      return debuggerPage(c, ui);
    case "Repair":
      return `<section><h2>Repair lines 3–5</h2><p>The local JavaScript interpreter accepts three assignments. Use NumPy’s name np. The training arrays low and span are already available.</p>
 <ol><li>Assign height from height_cm, optionally dividing by 1, 10 or 100.</li><li>Build row with np.array and two nested bracket pairs. Put speed and height in the required order.</li><li>Assign scaled either row or (row - low) / span.</li></ol>
 <div class="compare"><section>Original${ui.code(original)}</section><section>${ui.note("edit", "Your three assignments")}</section></div>
 ${ui.btn("pipeTests", "Test pipeline", "primary")} ${ui.btn("inspect", "Trace edit")} ${c.help < 4 ? ui.btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${[
   "Compare the units on the sensor and training table.",
   "Read the training columns from left to right.",
   "Subtract the training minima before dividing by the stored ranges.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join(
     "",
   )}${c.help === 4 ? "<h3>Verified reference</h3>" + ui.code(source(repair).join("\n")) : ""}
 <div id="pipeResults" role="status">${results(c)}</div>${next("Model", "Compare errors")}</section>`;
    case "Model":
      return inspector(c, ui);
  }
}

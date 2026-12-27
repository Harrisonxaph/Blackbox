import { lessons } from "./lessons.js";
import data from "./rover.json" with { type: "json" };
const { scores, hazards, runs, controls } = data;
Object.freeze(scores);
Object.freeze(hazards);
export const original = "score > threshold";
const repair = "score >= threshold";
export function compare(body) {
  const m =
    /^ *(score|threshold|\d{1,3}) *(==|!=|>=|<=|>|<) *(score|threshold|\d{1,3}) *$/.exec(
      body,
    );
  if (!m || [m[1], m[3]].some((v) => /^0\d/.test(v)))
    throw Error(
      "Use two names or whole numbers with a comparison between them. Check spelling and use two symbols for equality.",
    );
  return (score, threshold) => {
    const value = (v) =>
      v === "score" ? score : v === "threshold" ? threshold : Number(v);
    const x = value(m[1]),
      y = value(m[3]);
    return {
      ">": x > y,
      "<": x < y,
      ">=": x >= y,
      "<=": x <= y,
      "==": x === y,
      "!=": x !== y,
    }[m[2]];
  };
}
export function evaluate(body, threshold) {
  const decide = compare(body);
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100)
    throw Error("Invalid threshold");
  let fp = 0,
    fn = 0;
  const rows = scores.map((score, i) => {
    const stop = decide(score, threshold),
      hazard = hazards[i];
    if (stop && !hazard) fp++;
    if (!stop && hazard) fn++;
    return { score, hazard, stop, fp, fn };
  });
  return { rows, fp, fn, rate: (fp + fn) / scores.length, cost: fp + 3 * fn };
}
export function checks(body) {
  const decide = compare(body);
  return controls.map(([x, t, want]) => ({ x, t, want, got: decide(x, t) }));
}
export function valid(body) {
  try {
    return checks(body).every((c) => c.want === c.got);
  } catch {
    return false;
  }
}
const tested = (c) => c.tests.at(-1)?.body === c.body && valid(c.body);
const manual = (c) =>
  ["fp", "fn", "percent"].every(
    (k, i) =>
      Number(c.notes[k]) === [runs[0].fp, runs[0].fn, runs[0].rate * 100][i],
  );
const thresholds = [40, 60, 80];
const policy = (c) =>
  thresholds.includes(Number(c.notes.choice)) &&
  runs.slice(1).find((r) => r.threshold === Number(c.notes.choice)).cost ===
    Math.min(...runs.slice(1).map((r) => r.cost));
export function complete(c) {
  return (
    c.mode !== 3 &&
    manual(c) &&
    tested(c) &&
    policy(c) &&
    c.traced === true &&
    thresholds.every((t) => c.experiments.includes(String(t))) &&
    ["prediction", "diagnosis", "explanation"].every((k) => c.notes[k]?.trim())
  );
}
const bool = (v) => (v ? "True" : "False");
const summary = (r) =>
  r.fp +
  " false alarms · " +
  r.fn +
  " misses · " +
  Math.round(r.rate * 100) +
  "% error · " +
  r.cost +
  " cost units";
function table(r) {
  return `<table><caption>Ten synthetic validation runs · one per row</caption><thead><tr><th>Score</th><th>Hazard</th><th>Action</th><th>Outcome</th></tr></thead><tbody>${r.rows.map(({ score, hazard, stop }) => `<tr><td><span class="meter" style="--points:${score}%">${score}</span></td><td>${bool(hazard)}</td><td>${stop ? "Brake" : "Drive"}</td><td class="${stop === hazard ? "good" : "bad"}">${stop === hazard ? "Correct" : stop ? "False alarm" : "Miss"}</td></tr>`).join("")}</tbody></table>`;
}
const rule = (body, x, t) => [
  "score = " + x,
  "threshold = " + t,
  "stop = " + body,
  "print(stop)",
];
export function steps(c) {
  const body =
    c.trace === "broken" ? original : c.trace === "fixed" ? repair : c.body;
  const x = scores[c.sample],
    stop = compare(body)(x, 60);
  return rule(body, x, 60).map((text, j) => ({
    text,
    line: j + 1,
    stop: j >= 2 ? stop : null,
    info: [
      "Store the integer score from this run.",
      "Set the threshold to 60 points. The score stays fixed.",
      "Read the right side first. Store " +
        bool(stop) +
        " in stop." +
        (stop !== x >= 60
          ? " First divergence from the required action."
          : " This agrees with the rule."),
      "Output " +
        bool(stop) +
        " · " +
        (stop ? "brake" : "drive") +
        ". Printing only reports the decision.",
    ][j],
  }));
}
export function alarmPage(
  c,
  { btn, link, next, code, note, esc, timer, speed, feedback },
) {
  const before = evaluate(original, 60);
  const n = c.notes;
  const incident =
    '<div class="tag">CASE 003 &nbsp; / &nbsp; ROVER SAFETY</div>';
  const foundations = `<section><h2>When does a gate open?</h2><p>A threshold is the point where a decision changes. A ride requires a height of at least 120 cm. Exactly 120 qualifies.</p>${code("height = 120\nminimum = 120\nallowed = height >= minimum\nprint(allowed)")}<ol><li>Assign the whole number 120 to height. Try 119 and the child falls short.</li><li>Name the limit minimum. Changing this changes the rule for everyone.</li><li>Compare first. &gt;= means greater than or equal to. A strict &gt; excludes a tie. The single = saves the Boolean (yes or no) answer, True or False, in allowed.</li><li>Parentheses give print the answer to display. Here it prints True. Removing this line leaves the decision stored but unseen.</li></ol></section>
 <section><h2>Two ways to get it wrong</h2><p>Positive means the rover signals danger. A false positive is an unnecessary stop on clear ground. A false negative is driving into a real hazard.</p>${code("stop = True\nhazard = False\nfalse_alarm = stop and not hazard\nmiss = not stop and hazard")}<p>First store the action and the observation separately. Swap either value and the disagreement disappears. True and False start with capitals. Line 3 reverses hazard with not, then and requires both sides to be true. Here false_alarm is True. Line 4 reverses stop instead to detect a missed hazard. Here miss is False.</p><p>In four runs, one false alarm and one miss give ● ● ○ ○. Filled circles are errors. Error rate = (1 + 1) ÷ 4 = 0.5 or 50%. Parentheses combine the mistakes before dividing by all runs. If one unnecessary stop costs 1 unit and a miss costs 3, total cost is 1 + 3 × 1 = 4 units. These are fictional priorities.</p>${next("Evidence", "Audit the rover")}</section>`;
  switch (c.page) {
    case "Desk":
      return `<article class="hero rover">${incident}<h1>False Alarm</h1><p>Rover Kestrel brakes on clear ground but drives past a hazard at exactly 60 points. Mission rules require braking at 60 or above.</p><div class="actions">${next(c.mode >= 2 ? "Evidence" : "Start", "Investigate the signal")}<span>10–20 min</span></div></article><section><h2>Flight recorder · run 6</h2><p>Score 60 / 100 · Hazard confirmed · Recorded action <b>Drive</b></p><p>Is the comparison wrong, the score misleading, or both? Repair the decision first. Then weigh delays against missed hazards.</p>${link("Debugger", "Inspect decision")} ${link("Model", "Compare settings")}</section>`;
    case "Knowledge":
      return (
        "<section><h2>Rover field guide</h2><p>A score is a number assigned by a model. Here it ranges from 0 to 100. Higher means more danger. A score of 60 does not necessarily mean a 60% chance. A threshold is the cut-off we choose to turn that number into an action.</p>" +
        link("Start", "Review Boolean decisions") +
        "</section><section><h2>Python refreshers</h2>" +
        lessons
          .map(
            ([name, intro, src, why]) =>
              "<details><summary>" +
              name +
              "</summary><p>" +
              intro +
              "</p>" +
              code(src) +
              "<ol>" +
              why
                .split("|")
                .map((t) => "<li>" + t + "</li>")
                .join("") +
              "</ol></details>",
          )
          .join("") +
        "</section>"
      );
    case "Start":
      return foundations;
    case "Evidence":
      return `<section>${incident}<h2>Count the mistakes</h2><p>A higher score means more danger, not a measured probability. Each bar shows points out of 100. Hazard is the reviewer’s observation. The browser applies the original decision at 60 to fixed scores. Count false alarms and misses separately. These runs cannot predict future safety.</p>${table(before)}${note("fp", "False positives")}${note("fn", "False negatives")}${note("percent", "Error rate as a percentage without %")}${btn("audit", "Check my counts")}${n.checked === "yes" ? `<p role="status">${manual(c) ? "✓ Counts and percentage agree." : "Count each kind of disagreement once. Add them, divide by ten and multiply by 100."}</p>${countLesson(code)}` : ""}</section><section><h2>Predict the output</h2>${code(rule(original, 60, 60).join("\n"))}${note("prediction", "At 60 points, what will the original comparison print? What might raising the limit change?")}${next("Debugger", "Trace a decision")}</section>`;
    case "Debugger": {
      const list = steps(c),
        j = c.step,
        v = list[j];
      return `<section>${incident}<h2>Decision trace</h2><p>Live browser simulation of four Python lines. Pick a score. The highlighted line has just run. Select a line to pause after it runs.</p><div class="actions">${[4, 5, 6].map((i) => btn("sample" + i, scores[i] + " points", c.sample === i ? "selected" : "")).join("")}</div>
 <div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference") : ""}</div><div class="trace">${list.map((l, i) => btn("line" + l.line, (c.points.includes(l.line) ? "● " : "  ") + l.line + "  " + esc(l.text), j === i ? "current" : "", 'aria-pressed="' + c.points.includes(l.line) + '"')).join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", j ? "" : "disabled")}${btn("step", "Step →", "primary", j === 3 ? "disabled" : "")}${btn("run", timer ? "Pause" : "Run", "", j === 3 ? "disabled" : "")}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <p role="status">Line ${j + 1} · ${v.info}</p>${code("score (int) = " + scores[c.sample] + "\nthreshold (int) = " + (j ? 60 : "—") + "\nstop (bool) = " + (j >= 2 ? bool(v.stop) : "—"))}<details><summary>Execution history</summary>${list
   .slice(0, j + 1)
   .map((l) => "<p>" + l.info + "</p>")
   .join(
     "",
   )}</details>${note("diagnosis", "Which operator causes the boundary fault? Why?")}${next("Repair", "Repair the decision")}</section>`;
    }
    case "Repair":
      return `<section>${incident}<h2>Write the comparison</h2><p>Brake at or above the threshold, even if the threshold changes. Edit the expression after stop =. The browser interprets one comparison locally in JavaScript between score, threshold or whole points (0–999). Operators include &gt;, &lt;, &gt;=, &lt;=, == and !=.</p>${code(rule(original, 60, 60).join("\n"))}
 ${note("edit", "My expression for stop")}${btn("boundary", "Run boundary tests", "primary")} ${btn("inspect", "Trace edit")} ${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}
 ${[
   "Read the mission rule aloud.",
   "Try two equal numbers on paper.",
   "Look at the ride example in Start Here.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}${c.help === 4 ? code(rule(repair, 60, 60).join("\n")) : ""}
 <div id="boundary" role="status">${boundaryResult(c)}</div>${next("Model", "Compare thresholds")}</section>`;
    case "Model": {
      const t = c.limit,
        r = evaluate(repair, t);
      return `<section>${incident}<h2>Which threshold costs less?</h2><p>These trials use the mission rule, including ties, regardless of your edit. Only the threshold changes. One false alarm costs 1 unit of delay. A miss costs 3 units of damage. Log each trial before choosing.</p>
 <div class="actions">${thresholds.map((v) => btn("limit" + v, "Test " + v, v === t ? "selected" : "")).join("")}</div>
 <p role="status">Threshold ${t} · ${summary(r)}</p>${code("Total · " + r.fp + " + 3 × " + r.fn + " = " + r.cost)}
 ${table(r)}<p>Bars show fixed scores from 0 to 100. The browser compares each to the selected threshold. The observations stay fixed too. Lowering it can catch more hazards and trigger more unnecessary stops.</p>
 <h3>Logged trials</h3>${c.experiments.map((x) => "<p>" + x + " points · " + summary(evaluate(repair, +x)) + "</p>").join("")}</section>
 <section><h2>Mission recommendation</h2><p>Choose the lowest cost among these three on validation data. No model was retrained. A separate evaluation would be needed before deployment.</p>${note("choice", "Chosen threshold in points")}${note("explanation", "Justify your choice using both costs. Why can a correct comparison still miss hazards?")}${c.mode === 3 ? "Practice only" : btn("finish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p role="status">${feedback}</p>${link("Repair", "Review repair")}</section>`;
    }
  }
}
function countLesson(code) {
  return `<details><summary>How Python counts the errors</summary>${code("fp = 0\nfn = 0\nfor i in range(len(scores)):\n    stop = scores[i] > 60\n    if stop and not hazards[i]:\n        fp += 1\n    if not stop and hazards[i]:\n        fn += 1\nrate = (fp + fn) / len(scores)\ncost = fp + 3 * fn")}<p>Lines 1–2 reset each counter once. Line 3 uses len to count scores and range to visit indexes 0 through 9. The colon starts the indented loop. Line 4 selects score i and makes the original decision.</p><p>Lines 5–8 look up the observation with the same index. Each if runs its more deeply indented += 1 only when that error occurs. Unconditional adds would count every row. Lines 9–10 return to the left margin for the final share and cost. * multiplies before addition. Reject empty or unequal lists before division.</p><p>Recorded CPython result · ${summary(runs[0])}</p></details>`;
}
function boundaryResult(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const rows = checks(c.body);
    return `<h3>${tested(c) ? "✓ Boundary checks passed" : "Review failed checks"}</h3><p>Browser decisions vs recorded CPython expectations</p>${rows.map((r) => '<div class="' + (r.got === r.want ? "good" : "bad") + '">' + (r.got === r.want ? "✓" : "×") + " " + r.x + " at limit " + r.t + " · expected " + bool(r.want) + " · got " + bool(r.got) + "</div>").join("")}<p>Original at 60 · ${summary(runs[0])}</p><p>Edit at 60 · ${summary(evaluate(c.body, 60))}</p>`;
  } catch (e) {
    return e.message;
  }
}
export function levels(c) {
  return [
    tested(c) ? 4 : 0,
    manual(c) ? 4 : 0,
    policy(c) ? 2 : 0,
    c.traced && tested(c) ? 4 : 0,
  ];
}

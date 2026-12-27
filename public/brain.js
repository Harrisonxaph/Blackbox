import data from "./brain.json" with { type: "json" };
import { playback } from "./playback.js";
const { checks, runs } = data;
const original = "updated = weight + rate * gradient";
const reference = "updated = weight - rate * gradient";
const rates = runs.map((r) => String(r.rate));
const fmt = (n) => String(Number(n.toPrecision(5)));
export function parse(body) {
  const m =
    /^[ \t]*updated[ \t]*=[ \t]*weight[ \t]*([+-])[ \t]*(rate|gradient)[ \t]*\*[ \t]*(rate|gradient)[ \t]*$/.exec(
      body,
    );
  if (!m)
    throw Error(
      "Keep the assignment to updated. Use weight, a plus or minus sign and two factors separated by *.",
    );
  return (s) => {
    const value = s.weight + (m[1] === "+" ? 1 : -1) * s[m[2]] * s[m[3]];
    if (!Number.isFinite(value))
      throw Error("Nonfinite update. Stop before replacing the weight.");
    return value;
  };
}
function verify(body) {
  const update = parse(body);
  return checks.map((s) => Math.abs(update(s) - s.updated) < 1e-10);
}
const passed = (c) =>
  c.tests.at(-1)?.body === c.body &&
  c.tests.at(-1).ok &&
  verify(c.body).every(Boolean);
const hand = (c) =>
  ["loss", "gradient", "updated"].every(
    (k) => Number(c.notes[k]) === checks[0][k],
  );
const compared = (c) => rates.every((r) => c.experiments.includes(r));
export function silent(run) {
  return run.frames[0].active.map((_, j) =>
    run.frames.every((f) => f.active[j] === 0),
  );
}
const silentUnit = silent(runs[1]).indexOf(true) + 1;
function remaining(c) {
  if (c.mode === 3) return "Practice only.";
  if (!hand(c) || !c.notes.prediction?.trim())
    return "Complete the three hand calculations and prediction in Evidence.";
  if (!c.traced || !c.notes.diagnosis?.trim())
    return "Trace the original to print and explain the sign.";
  if (!passed(c)) return "Verify the current update in Repair.";
  if (!compared(c))
    return "Log all four learning rates, including the safety stop.";
  if (Number(c.notes.unit) !== silentUnit)
    return "Find the unit silent throughout the run at 0.1. Check every step.";
  if (!c.notes.explanation?.trim())
    return "Explain your rate choice, the inactive unit and a further test.";
  return "";
}
export const levels = (c) => [
  passed(c) ? 4 : 0,
  hand(c) ? 4 : 0,
  compared(c) && Number(c.notes.unit) === silentUnit ? 4 : 0,
  c.traced && passed(c) ? 4 : 0,
];
export function initialize(c) {
  c.body = c.notes.edit = original;
  c.runIndex = 1;
  c.frame = 0;
}
export function restore(c) {
  if (
    ![0, 1, 2, 3].includes(c.runIndex) ||
    !Number.isInteger(c.frame) ||
    !runs[c.runIndex].frames[c.frame] ||
    !c.experiments.every((x) => rates.includes(x)) ||
    c.notes.edit !== c.body ||
    c.step >= steps(c).length
  )
    throw Error("Invalid training record.");
  c.done = c.done && !remaining(c);
}
export function action(c, a) {
  if (a === "brainMath") {
    if (Number(c.notes.loss) !== 4)
      return "Square the difference, including its sign.";
    if (Number(c.notes.gradient) !== -4)
      return "Double the signed error. Which value comes first in weight minus target?";
    return hand(c)
      ? "✓ All three calculations agree with PyTorch."
      : "Subtract the signed step. Subtracting a negative number moves right.";
  }
  if (a === "brainTests") {
    let ok = false;
    try {
      ok = verify(c.body).every(Boolean);
    } catch {}
    c.tests.push({ body: c.body, help: c.help, ok });
    return "";
  }
  if (/^rate[0-3]$/.test(a)) {
    c.runIndex = Number(a.at(-1));
    c.frame = 0;
    return "";
  }
  if (
    a === "earlier" ||
    a === "later" ||
    a === "lastFrame" ||
    a === "initial"
  ) {
    const last = runs[c.runIndex].frames.length - 1;
    c.frame = Math.min(
      last,
      Math.max(
        0,
        {
          earlier: c.frame - 1,
          later: c.frame + 1,
          lastFrame: last,
          initial: 0,
        }[a],
      ),
    );
    return "";
  }
  if (a === "logBrain") {
    const rate = rates[c.runIndex];
    if (!c.experiments.includes(rate)) c.experiments.push(rate);
    return "Logged rate " + rate;
  }
  if (a === "brainFinish") {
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
  const updated = parse(body)(checks[0]);
  return [
    ["weight = 1.0", "weight · float · starting prediction 1"],
    ["target = 3.0", "target · float · desired prediction 3"],
    ["rate = 0.25", "rate · float · take one quarter of the slope magnitude"],
    ["error = weight - target", "error · float · 1 − 3 = −2"],
    ["loss = error ** 2", "loss · float · (−2)² = 4"],
    ["gradient = 2 * error", "gradient · float · 2 × (−2) = −4"],
    [body, "updated · float · " + updated + " · previous weight still 1"],
    [
      "print(updated)",
      "Output · " + updated.toFixed(1) + " · new loss " + (updated - 3) ** 2,
    ],
  ].map(([src, info], i) => ({
    line: i + 1,
    src,
    info,
    output: i === 7 ? updated : null,
  }));
}
function lesson({ code, next }) {
  return `<section><div class="tag">01 / ONE ADJUSTABLE NUMBER</div><h2>Move the arm toward a mark</h2>
 <p>Imagine a dial controlling a robot arm. The dial setting is a weight. For this first model its value is also the arm’s predicted position. A target tells us where we want it to go.</p>
 ${code("weight = 4.0\ntarget = 2.0\nerror = weight - target\nloss = error ** 2\nprint(loss)")}
 <p>The first two lines assign decimal numbers (floats) to names. The third subtracts the target to measure a signed gap. The fourth uses ** 2 to multiply that gap by itself. This penalty is called loss. The last line prints 4.0. Without squaring, a large negative miss could look better than zero.</p>
 ${code("Position  0   1   2   3   4\nLoss      4   1   0   1   4")}
 <p>Read across for position and down for its squared gap from 2. The smallest loss sits at the target. These illustrative values use the same formula.</p></section>
 <section><h2>Which way is downhill?</h2><p>A gradient tells us the local slope. At position 4 a move to the right makes loss rise. At position 0 it makes loss fall. For this squared gap with a direct dial, the slope is twice the signed gap. Other models need their own calculation.</p>
 <details><summary>Why twice the gap?</summary><p>Compare two nearby settings at 3.9 and 4.1. Their losses are 3.61 and 4.41. Rise divided by distance is (4.41 − 3.61) ÷ (4.1 − 3.9) = 4. For this bowl, equal moves on either side give exactly twice the middle gap. Here that is 2 × (4 − 2).</p></details>
 ${code("error = 2.0\ngradient = 2 * error\nrate = 0.25\nmove = rate * gradient\nprint(move)")}
 <p>Start with the gap above. A single * multiplies, giving a slope of 4. The learning rate chooses how much of that slope to use. Multiplying gives a signed step of 1, which print displays. To go downhill subtract that step from 4 and land at 3. Loss falls from 4 to 1.</p>
 <p>When the gradient is negative, subtracting it increases the weight. A very large step can jump past the target. An optimiser is a rule for applying these updates.</p>${next("Evidence", "Calculate a new case")}</section>`;
}
function evidence(c, { note, btn, code, feedback, next, link }) {
  return `<section><h2>Bench test · opposite side</h2><p>Now the arm starts at 1. Target 3. Rate 0.25. Calculate the downhill step before comparing with the technician’s code.</p>
 ${c.mode === 0 ? "<p>First subtract the target. Square that gap for loss. Double the original gap for the gradient. Subtract a quarter of the gradient from the starting weight.</p>" : ""}
 ${note("loss", "Starting squared loss")}${note("gradient", "Signed gradient")}${note("updated", "Expected downhill weight")}
 ${btn("brainMath", "Check against PyTorch", "primary")}<p id="reconcile" role="status">${feedback}</p>
 ${hand(c) ? torchLesson(code) : link("Start", "Review the worked example")}</section>
 <section><h2>Technician’s script</h2>${code(
   steps({ trace: "broken" })
     .map((t) => t.src)
     .join("\n"),
 )}
 <p>Python multiplies before adding. updated stores a new number without changing weight. print shows that number. This script runs without an exception.</p>
 ${note("prediction", "What prints? Will the squared loss rise or fall?")}${next("Debugger", "Trace the script")}</section>`;
}
function torchLesson(code) {
  return `<details><summary>How PyTorch checked your calculation</summary>
 ${code("import torch\nw = torch.tensor(1.0, requires_grad=True)\nloss = (w - 3.0) ** 2\nloss.backward()\nprint(w.grad)")}
 <ol><li>Import makes the PyTorch library available as torch.</li><li>The dot selects its tensor function. A tensor holds numbers, here just one. The comma separates the value from a named setting. True tells PyTorch to track operations for differentiation.</li><li>Parentheses make subtraction happen before squaring.</li><li>Calling backward traces how the loss depends on the weight and stores its slope. This is automatic differentiation. Skip it and the gradient is missing.</li><li>Read the grad attribute with a dot. The recorded gradient is −4.</li></ol>
 ${code("opt = torch.optim.SGD([w], lr=0.25)\nopt.step()\nprint(w.item())")}
 <p>SGD builds an optimiser called stochastic gradient descent. Brackets list the weights to adjust. lr names the learning rate. step uses the stored gradient to change w. item extracts the number so print displays 2.0. The Python recording uses double precision for this check.</p></details>`;
}
function results(c) {
  if (c.tests.at(-1)?.body !== c.body) return "";
  try {
    const tests = verify(c.body),
      update = parse(c.body);
    return `<h3>${passed(c) ? "✓ Update checks passed" : "Review the update"}</h3>
 <p>First loss · 4 before → ${fmt((update(checks[0]) - 3) ** 2)} after. Check each local update against recorded PyTorch SGD.</p>
 <table><caption>One step per independent example</caption><thead><tr><th>Start</th><th>Goal</th><th>Rate</th><th>Edit</th><th>SGD</th></tr></thead><tbody>${checks.map((s, i) => `<tr><td>${s.weight}</td><td>${s.target}</td><td>${s.rate}</td><td>${fmt(update(s))} ${tests[i] ? "✓" : "×"}</td><td>${fmt(s.updated)}</td></tr>`).join("")}</tbody></table>`;
  } catch (e) {
    return e.message;
  }
}
function workshop(c, { note, btn, code, next }) {
  return `<section><h2>Repair line 7</h2><p>The local interpreter accepts one assignment to updated. Start with weight, choose + or − (type a normal minus key) and multiply two factors drawn from rate and gradient.</p>
 <div class="compare"><section>Original${code(original)}</section><section>${note("edit", "Your Python assignment")}</section></div>
 <div class="actions">${btn("brainTests", "Test update", "primary")}${btn("inspect", "Trace edit")}${c.help < 4 ? btn("hint", c.help === 3 ? "Reveal reference" : "Next hint") : ""}</div>
 ${[
   "Which direction is downhill for a negative gradient?",
   "Keep the product of rate and gradient.",
   "Subtract the signed step from the weight.",
 ]
   .slice(0, c.help)
   .map((t) => "<p>" + t + "</p>")
   .join("")}
 ${c.help === 4 ? "<h3>Verified reference</h3>" + code(reference) : ""}
 <div id="brainResults" role="status">${results(c)}</div>${next("Model", "Compare network runs")}</section>`;
}
function network(code) {
  return `<section><div class="tag">02 / RECORDED PYTORCH TRAINING</div><h2>From one dial to a network</h2>
 <p>Now a robot must reach twice the input distance. Unlike the bench script, every run uses the correct downhill rule. Can the step size alone upset training?</p>
 ${code("Input → 3 hidden units → Output\n0.25  →                  0.50 goal")}
 <p>Each hidden unit multiplies the input by a weight and adds a starting offset called a bias. ReLU keeps positive results and turns everything else into zero. This output is its activation. The final layer adds up weighted activations plus a bias.</p>
 ${code("signal = 0.5 * 0.25 - 1.0\nactive = max(0, signal)\nprint(active)")}
 <p>Multiply first, then add a negative bias. max picks the larger of zero and −0.875. The printed zero means this unit is silent for this input. When every input stays on the negative side, ReLU blocks the gradient to its incoming weights. This is a dead unit on those examples.</p>
 <details><summary>Training recipe and Python</summary>
 <p>CPU PyTorch ${data.version} · seed ${data.seed} · 32-bit floats · SGD with zero momentum and weight decay. Identical initial weights for each rate. The first layer starts with weights between 0.3 and 0.7 and biases 0.1, 0.2 and −1. The last starts with weights 0.25 and bias 0.</p>
 ${code("Training   " + data.train.join(", ") + "\nValidation " + data.valid.join(", "))}
 <p>These are synthetic input distances. Targets are twice each distance. All five training examples contribute to every update. The four validation inputs only measure performance. No final evaluation is implied.</p>
 ${code("opt.zero_grad()\nguess = net(x)\nloss = ((guess - 2 * x) ** 2).mean()\nloss.backward()\nopt.step()")}
 <ol><li>Clear old gradients or they will accumulate.</li><li>Pass the five-row input tensor x through the network to get five guesses.</li><li>Subtract the target for each row, square the differences and call mean to average them.</li><li>Calculate a gradient for every trainable number.</li><li>Apply one update. The recorder checks for nonfinite losses, gradients and proposed weights before continuing.</li></ol></details></section>`;
}
function curve(frames, step) {
  if (frames.length < 2) return "";
  const top = Math.max(...frames.flatMap((f) => [f.train, f.valid]));
  const x = (i) => 84 + (228 * i) / (frames.length - 1);
  const y = (n) => 146 - (128 * n) / top;
  const points = (k) => frames.map((f, i) => x(i) + "," + y(f[k])).join(" ");
  return `<svg role="img" aria-label="Loss by update. Values in Compare every step." style="width:100%;max-width:500px;display:block;margin:auto" viewBox="0 0 328 183">
 <path d="M84 18V146H312M84 82H312" stroke="#64758a" fill="none"/>
 <path d="M${x(step)} 13V150" stroke="#e5edf6" stroke-dasharray="2 3"/>
 <polyline points="${points("train")}" stroke="#64efff" stroke-width="2.5" fill="none"/>
 <polyline points="${points("valid")}" stroke="#ffba52" stroke-width="2.5" stroke-dasharray="6 4" fill="none"/>
 <g font-size="12" fill="#e1ecf5" text-anchor="end"><text x="78" y="22">${fmt(top)}</text><text x="78" y="150">0</text><text x="61" y="85">Loss</text></g>
 <g fill="#e1ecf5" font-size="12" text-anchor="middle"><text x="84" y="165">0</text><text x="198" y="165">6</text><text x="312" y="165">12</text><text x="198" y="180">Update</text></g></svg>
 <p>Across is the update count. The dotted marker follows your step. Height shows PyTorch’s average squared miss on training inputs (solid) and separate validation inputs (dashed). Lower is closer. The vertical scale changes by run, so compare numbers across rates. Overlapping lines can hide each other.</p>`;
}
function runPanel(c, btn) {
  const run = runs[c.runIndex],
    frames = run.frames,
    f = frames[c.frame],
    end = frames.length - 1;

  return `<section><h2>Inspect one training step</h2><p>Choose a rate. Step 0 is before any update. Compare the same step across rates. Log all four recordings, including the extreme safety test. Values are rounded to five significant digits.</p>
 <div class="actions">${rates.map((r, i) => btn("rate" + i, i === 3 ? "Overflow test" : r, i === c.runIndex ? "selected" : "", "aria-pressed=" + (i === c.runIndex))).join("")}</div>
 <div class="actions">${btn("initial", "Start", "", c.frame ? "" : "disabled")}${btn("earlier", "Previous", "", c.frame ? "" : "disabled")}${btn("later", "Next step", "primary", c.frame === end ? "disabled" : "")}${btn("lastFrame", "Last step", "", c.frame === end ? "disabled" : "")}</div>
 <div role="status"><h3>Rate ${run.rate} · step ${c.frame} of ${end}</h3>
 ${run.stop ? `<p class="bad">Stopped · ${run.stop}. The stress rate means 3 multiplied by 10 to the power 38. A proposed number exceeded the finite range. No unsafe update was applied. Return to a smaller rate and check again.</p>` : ""}
 <p>Training loss · ${fmt(f.train)}<br>Validation loss · ${fmt(f.valid)}<br>Largest absolute gradient · ${fmt(f.peak)}</p>
 <table><caption>Hidden units · current training batch</caption><thead><tr><th>Unit</th><th>Active</th><th>Gradient</th></tr></thead><tbody>${f.active.map((n, j) => `<tr><th>${j + 1}</th><td>${n}/5</td><td>${fmt(f.slopes[j])}</td></tr>`).join("")}</tbody></table>
 <p>Active counts positive outputs among five inputs. Gradient is the signed slope for that unit’s incoming weight. The largest magnitude above includes all weights and biases. One zero alone cannot diagnose a dead unit.</p>
 </div>
 ${curve(frames, c.frame)}
 <details><summary>Inspect activation history</summary>
 <table><caption>Positive outputs out of five per unit</caption><thead><tr><th>Step</th><th>Unit 1</th><th>Unit 2</th><th>Unit 3</th></tr></thead><tbody>${frames.map((t, i) => "<tr><th>" + i + "</th>" + t.active.map((n) => "<td>" + n + "</td>").join("") + "</tr>").join("")}</tbody></table>
 <p>Look down each column. A zero throughout means silence on this batch. A change to zero can signal that a large step pushed the unit into the flat part of ReLU.</p></details>
 <details><summary>Compare every step</summary>
 <table><caption>PyTorch mean squared errors and maximum gradient magnitude</caption><thead><tr><th>Step</th><th>Train</th><th>Valid</th><th>Peak</th></tr></thead><tbody>${frames.map((t, i) => `<tr><th>${i}</th><td>${fmt(t.train)}</td><td>${fmt(t.valid)}</td><td>${fmt(t.peak)}</td></tr>`).join("")}</tbody></table>
 <p>Read down for successive updates. Lower loss means closer reaches on that group. Rapidly growing loss and gradients suggest instability. Twelve updates on these points cannot establish a universally best rate.</p></details>
 ${btn("logBrain", "Log run", "primary")}</section>`;
}
function lab(c, { btn, note, feedback, link, code }) {
  return (
    network(code) +
    runPanel(c, btn) +
    `<section><h2>Training log</h2><p id="reconcile" role="status">${feedback.startsWith("Logged") ? feedback : ""}</p>
 <p>Each log compares initial and last validation loss across the entire recording. A rejected step has no resulting loss.</p>
 ${c.experiments
   .map((x) => {
     const r = runs[rates.indexOf(x)];
     return `<p>Rate ${x} · ${r.stop || fmt(r.frames[0].valid) + " → " + fmt(r.frames.at(-1).valid)}</p>`;
   })
   .join("")}
 ${note("unit", "Which unit was silent throughout the 0.1 run? Enter its number.")}
 ${note("explanation", "Which rate would you investigate next and why? Explain the silent unit and propose a test that changes only its initial bias.")}
 ${c.mode === 3 ? "Practice only" : btn("brainFinish", c.done ? "✓ Completed" : "Complete investigation", "primary")}<p id="brainStatus" role="status">${feedback.startsWith("Logged") ? "" : feedback}</p>${link("Repair", "Review update")}</section>`
  );
}
export function page(c, ui) {
  switch (c.page) {
    case "Desk":
      return `<article class="hero arm"><div class="tag">CASE 012 &nbsp; / &nbsp; ROBOTICS BAY</div><h1>The Unstable Brain</h1><p>A robot arm moves farther from its target after practice. The team suspects the training code. Can a correct update also make things worse?</p><div class="actions">${ui.next(c.mode >= 2 ? "Evidence" : "Start", "Open investigation")}<span>10–20 min</span></div></article>
 <section><h2>Bench report</h2><p>Start with one adjustable number. Then inspect a three-unit neural network and find out why a unit stopped contributing.</p><p>Synthetic distances · live browser arithmetic and recorded CPU PyTorch runs.</p>${ui.link("Evidence", "Inspect the bench test")}</section>`;
    case "Start":
    case "Knowledge":
      return lesson(ui);
    case "Evidence":
      return evidence(c, ui);
    case "Debugger": {
      const h = steps(c);
      return `<section><h2>Trace one update</h2><p>Local browser replay. The highlight marks the line just run. Select a line to pause after it.</p>
 ${playback(c, ui, h, c.step >= 6 && h[7].output !== checks[0].updated ? '<p class="bad">First divergence at line 7 · compare the direction and size of the move.</p>' : "")}
 ${ui.note("diagnosis", "Why did the script move away from 3 despite computing the right gradient?")}${ui.next("Repair", "Repair the update")}</section>`;
    }
    case "Repair":
      return workshop(c, ui);
    case "Model":
      return lab(c, ui);
  }
}

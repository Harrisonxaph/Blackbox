import test from "node:test";
import assert from "node:assert/strict";
import data from "../public/data.json" with { type: "json" };
import { simulate, verify, score } from "../public/engine.js";
const edit = (src) => src.split("\n").slice(2, -2).join("\n");
const repair = edit(data.reference);
for (const [id, c] of data.cases.entries()) {
  test("CPython parity and controls " + id, () => {
    for (const [src, k] of [
      [data.reference, "fixed"],
      [c.original, "broken"],
    ]) {
      assert.deepEqual(simulate(edit(src), c.p, c.a), c[k]);
      assert.equal(
        verify(edit(src), c.p, c.a).every((t) => t.ok),
        k === "fixed",
      );
    }
  });
}
test("reject invalid data and misleading edits", () => {
  for (const [x, y] of [
    [[], []],
    [[0], [1, 1]],
    [[2], [0]],
    [[true], [1]],
  ])
    assert.throws(() => score(x, y));
  for (const wrong of [
    "    correct = 3",
    repair.replace("==", "!="),
    repair.replace("[i]", "[4]"),
  ])
    assert.ok(
      verify(wrong, data.cases[0].p, data.cases[0].a).some((r) => !r.ok),
    );
  for (const bad of [
    "print(1)",
    "  correct += 1",
    repair.replace(":", ""),
    repair.replace("actual", "missing"),
  ])
    assert.throws(() => simulate(bad, [0], [0]));
});
import { evaluate, valid, original, compare, steps } from "../public/alarm.js";
import rover from "../public/rover.json" with { type: "json" };
test("Rover counts and costs agree with Python", () => {
  for (const { threshold, repaired, ...expected } of rover.runs) {
    const { rows, ...actual } = evaluate(
      repaired ? "score >= threshold" : original,
      threshold,
    );
    assert.deepEqual(actual, expected);
    assert.equal(rows.length, 10);
  }
  assert.deepEqual(
    rover.runs.map((r) => r.cost),
    [7, 7, 4, 6],
  );
});
test("Boundary repair works across thresholds and operand order", () => {
  for (const edit of [
    original,
    "score = threshold",
    "score >= 60",
    "score == threshold",
    "True",
    "score > 59",
    "score < threshold",
  ])
    assert.equal(valid(edit), false);
  for (const edit of ["score >= threshold", "threshold <= score"]) {
    assert.equal(valid(edit), true);
    for (let t = 0; t <= 100; t++)
      for (let x = 0; x <= 100; x++) assert.equal(compare(edit)(x, t), x >= t);
  }
  assert.throws(() => evaluate(original, -1));
});
test("Original diverges at tie only", () => {
  for (const sample of [4, 5, 6]) {
    const trace = steps({ trace: "broken", sample });
    assert.equal(trace[2].info.includes("divergence"), sample === 5);
  }
});
import * as matrix from "../public/matrix.js";
import pairs from "../public/matrix.json" with { type: "json" };
const update = "counts[truth][guess] += 1";
test("Nested browser snapshots match Python for both axis orders", () => {
  for (const [edit, expected] of [
    [update, pairs.reference],
    ["counts[guess][truth] += 1", pairs.original],
  ]) {
    const steps = matrix.replay(edit).filter((t) => t.line === 5);
    assert.deepEqual(
      steps.map((t) => t.counts),
      expected,
    );
    for (const [i, t] of steps.entries()) {
      const v = matrix.measures(t.counts);
      assert.equal(v[4] + v[5], i + 1);
      assert.equal(v[6] + v[7], i + 1);
    }
  }
  assert.deepEqual(
    matrix.measures(pairs.reference.at(-1)),
    [3, 1, 2, 2, 4, 4, 5, 3],
  );
});
test("Matrix guard, absent classes and repair grammar", () => {
  for (const [a, p] of [
    [[], []],
    [[0], []],
    [[2], [0]],
    [[1], [false]],
  ])
    assert.throws(() => matrix.replay(update, a, p));
  assert.ok(matrix.valid(update));
  assert.ok(matrix.valid("counts [ truth ][ guess ]+=1"));
  for (const edit of [
    "counts[guess][truth] += 1",
    "counts[truth][guess] = 1",
    "counts[truth][truth] += 1",
    "counts[2][guess] += 1",
    "counts[truth] += 1",
    "print(1)",
  ])
    assert.ok(!matrix.valid(edit));
  assert.deepEqual(
    matrix.measures(matrix.replay(update, [0], [1]).at(-1).counts),
    [0, 1, 0, 0, 1, 0, 0, 1],
  );
});
test("Controlled flip and backup validation preserve fixed inputs", () => {
  const c = {
    notes: {},
    tests: [],
    experiments: [],
    step: 0,
    trace: "broken",
    done: false,
  };
  matrix.initialize(c);
  matrix.action(c, "reverse3");
  matrix.restore(c);
  assert.equal(c.experiments[0], "3");
  assert.equal(pairs.predictions[3], 1);
  assert.equal(matrix.complete(c), false);
  c.experiments.push("8");
  assert.throws(() => matrix.restore(c));
});
test("Each cell and margin lists exactly its contributing transmissions", () => {
  const counts = matrix.measures(pairs.reference.at(-1));
  assert.deepEqual(
    counts.map((_, i) => matrix.contributors(i).length),
    counts,
  );
  assert.deepEqual(matrix.contributors(1), [2]);
  assert.deepEqual(matrix.contributors(2), [1, 4]);
});
import * as rescue from "../public/minority.js";
import mission from "../public/minority.json" with { type: "json" };
test("Detector metrics and displayed function outputs agree with Python", () => {
  for (const [sample, r] of mission.cases.entries()) {
    assert.deepEqual(rescue.measure(mission.actual, r.predicted), r.metrics);
    const context = { sample, trace: "broken" };
    assert.equal(
      rescue.evaluate("total = tp + fp", r.metrics).value,
      r.reported,
    );
    const steps = rescue.steps(context);
    assert.deepEqual(
      steps.map((v) => v.line),
      [1, 6, 2, 3, r.reported === null ? 4 : 5, 6, 7],
    );
    assert.equal(steps[4].returned, steps[6].output);
    assert.equal(steps[5].local, undefined);
    assert.equal(steps[2].diverged, true);
  }
});
test("Unsupported data and zero denominators are distinct", () => {
  for (const [a, p] of [
    [[], []],
    [[0], []],
    [[2], [1]],
    [[false], [1]],
  ])
    assert.throws(() => rescue.measure(a, p));
  const clear = rescue.measure([0], [0]);
  for (const key of ["precision", "recall", "f1"])
    assert.equal(clear[key], null);
  assert.equal(rescue.measure([1], [0]).recall, 0);
  assert.equal(rescue.measure([1], [0]).f1, 0);
  assert.equal(rescue.measure([0], [1]).precision, 0);
});
test("Verify divisor as well as result on unseen inputs", () => {
  for (const line of ["total = tp + fn", "total=fn+tp"])
    assert.ok(rescue.verify(line).every((t) => t.ok));
  for (const line of ["total = tp + fp", "total = tp + 1", "total = tp + tp"])
    assert.ok(rescue.verify(line).some((t) => !t.ok));
  for (const line of ["total = tp - fn", "total = tp + unknown", "print(tp)"])
    assert.throws(() => rescue.parse(line));
});
test("Restoring an attempt recomputes completion and validates selected inputs", () => {
  const c = {
    notes: {},
    tests: [],
    experiments: [],
    step: 0,
    trace: "broken",
    done: true,
  };
  rescue.initialize(c);
  rescue.restore(c);
  assert.equal(c.done, false);
  c.sample = 3;
  assert.throws(() => rescue.restore(c));
});
test("Class mix changes accuracy without changing missed rescues", () => {
  for (const clear of [2, 8, 18, 98]) {
    const m = rescue.buildMix(clear);
    assert.equal(m.accuracy, clear / (clear + 2));
    assert.equal(m.recall, 0);
    assert.equal(m.fn, 2);
  }
  assert.throws(() => rescue.buildMix(-1));
});
import * as lab from "../public/memoriser.js";
import dev from "../public/memoriser.json" with { type: "json" };
test("Every browser learning curve point reproduces Python", () => {
  for (const r of dev.runs) assert.deepEqual(lab.run(r.size), r);
  assert.deepEqual(dev.runs.at(-1).validation, [17, 34, 28]);
  assert.throws(() => lab.run(0));
});
test("Fitting memorises only supplied examples and resolves distance ties in order", () => {
  const rows = [
    { x: 10, y: 1 },
    { x: 20, y: 0 },
  ];
  const nearest = lab.fit(rows, 2);
  rows[0].y = 0;
  assert.equal(nearest(15), 1);
  assert.equal(nearest(17), 0);
  assert.throws(() => lab.fit([], 2));
  assert.throws(() => lab.fit(rows, 1));
  assert.throws(() => lab.fit([{ x: 1, y: 3 }], 0));
});
test("Simulated selector matches original and repaired Python and never accepts final scores", () => {
  for (const t of dev.controls) {
    for (const [key, expected] of [
      ["training", t.original],
      ["validation", t.expected],
    ]) {
      const steps = lab.simulate("scores = " + key, t);
      assert.deepEqual(
        steps.filter((v, j) => v.line === 2 && j > 1).map((s) => s.best),
        expected,
      );
      assert.equal(steps.at(-1).output, String(expected.at(-1)));
    }
  }
  assert.throws(() => lab.verify("scores = test"));
  assert.ok(lab.verify("scores=validation").every((t) => t.ok));
  assert.ok(lab.verify("scores=training").some((t) => !t.ok));
});
test("An independent synthetic stream is reproducible and cannot reuse a development seed", () => {
  for (const n of [705, 1705, -1, 2 ** 32])
    assert.throws(() => lab.generate(n, 40));
  const rows = lab.generate(42, 40);
  assert.deepEqual(rows, lab.generate(42, 40));
  assert.notDeepEqual(rows, lab.generate(43, 40));
  const ids = new Set([...dev.train, ...dev.validation].map((r) => r.id));
  assert.ok(rows.every((r) => !ids.has(r.id)));
  assert.equal(rows[0].x, 252345);
});
test("Selection lock, saved score, failed checks and practice boundary", () => {
  const c = {
    mode: 0,
    tests: [],
    notes: {},
    experiments: [],
    step: 0,
    trace: "broken",
  };
  lab.initialize(c);
  lab.action(c, "finalTest");
  assert.equal(c.final, undefined);
  lab.action(c, "lockModel");
  assert.equal(c.lock, undefined);
  Object.assign(c.notes, {
    accuracy: "70",
    gap: "30",
    reason: "34 correct",
    prediction: "2",
    diagnosis: "memorised",
  });
  c.traced = true;
  c.experiments = ["0-96", "1-96", "2-96", "1-32"];
  lab.action(c, "selectorTests");
  lab.action(c, "lockModel");
  assert.equal(c.lock, undefined);
  c.body = c.notes.edit = "scores = validation";
  lab.action(c, "selectorTests");
  c.mode = 3;
  lab.action(c, "lockModel");
  assert.equal(c.lock, undefined);
  c.mode = 0;
  lab.action(c, "lockModel");
  assert.equal(c.lock.model, 1);
  assert.equal(c.final, undefined);
  lab.restore(c);
  lab.action(c, "finalTest");
  const record = structuredClone(c);
  assert.ok(c.final >= 0 && c.final <= 40);
  lab.action(c, "finalTest");
  assert.deepEqual(c, record);
  lab.restore(c);
  assert.throws(() => lab.restore({ ...c, lock: undefined }));
  assert.throws(() => lab.restore({ ...c, lock: { ...c.lock, model: 2 } }));
  assert.throws(() => lab.restore({ ...c, final: 41 }));
});
import * as leakage from "../public/genius.js";
import plant from "../public/genius.json" with { type: "json" };
const cleanPipeline = 'train = eligible\nfeature = "heat"\nfit = train';
test("All 18 live experiments agree with independent Pandas calculations", () => {
  for (const control of plant.runs) {
    const { overlap, late, ...actual } = leakage.audit(control);
    assert.deepEqual(actual, control);
  }
  const original = { notes: {}, trace: "broken" };
  leakage.initialize(original);
  assert.equal(leakage.steps(original).at(-1).output, "4");
  assert.equal(leakage.steps({ trace: "fixed" }).at(-1).output, "3");
});
test("Passing requires isolation, not high accuracy", () => {
  for (const { split, feature, scope } of plant.runs) {
    const body =
      "train = " +
      split +
      '\nfeature = "' +
      feature +
      '"\nfit = ' +
      (scope === "train" ? "train" : "pd.concat([train, valid])");
    assert.equal(
      leakage.verify(body).every(([ok]) => ok),
      body === cleanPipeline,
    );
  }
  assert.throws(() => leakage.parse(cleanPipeline + "\nprint(0)"));
  assert.throws(() => leakage.parse(cleanPipeline.replace("heat", "fault")));
  assert.ok(
    leakage
      .verify(cleanPipeline.replace('"heat"', "'heat'"))
      .every(([ok]) => ok),
  );
});
test("Unseen group split, shift control, invalid and empty cases", () => {
  const { early, eligible } = leakage.partition(plant.archive, plant.valid);
  assert.equal(early.length, 9);
  assert.equal(eligible.length, 8);
  assert.ok(
    eligible.every(
      (x) => x.day < 9 && !plant.valid.some((y) => y.robot === x.robot),
    ),
  );
  const changed = plant.valid.map((r) => ({ ...r, heat: r.heat + 40 }));
  const config = leakage.parse(cleanPipeline);
  assert.equal(leakage.audit(config, plant.archive, changed).centre, 6);
  assert.throws(() => leakage.partition([], plant.valid));
  assert.throws(() => leakage.partition(plant.archive, []));
  assert.throws(() => leakage.partition(plant.valid, plant.valid));
  assert.throws(() =>
    leakage.partition([{ ...plant.archive[0], fault: 2 }], plant.valid),
  );
});
test("Clean score alone cannot complete an uninvestigated or practice attempt", () => {
  const c = {
    notes: { edit: cleanPipeline },
    body: cleanPipeline,
    tests: [],
    experiments: [],
    mode: 0,
    trace: "broken",
    step: 0,
  };
  leakage.action(c, "leakTests");
  leakage.action(c, "leakFinish");
  assert.equal(c.done, false);
  c.mode = 3;
  assert.match(leakage.action(c, "leakFinish"), /Practice only/);
  assert.throws(() => leakage.restore({ ...c, config: "broken" }));
});
import * as pipe from "../public/pipeline.js";
import lander from "../public/pipeline.json" with { type: "json" };
const adapter =
  "height = height_cm / 100\nrow = np.array([[speed, height]])\nscaled = (row - low) / span";
test("Every combination of units, order and scale matches NumPy", () => {
  for (const control of lander.controls) {
    let edit = adapter;
    if (!control.convert) edit = edit.replace(" / 100", "");
    if (!control.reorder) edit = edit.replace("speed, height", "height, speed");
    if (!control.scale) edit = edit.replace("(row - low) / span", "row");
    const result = lander.packets.map((p) =>
      pipe.processPacket(p, pipe.parse(edit)),
    );
    assert.deepEqual(
      result.map((r) => r.scaled),
      control.scaled,
    );
    const output = result.map((r) => r.output);
    assert.deepEqual(output, control.output);
    const { mae, mse } = pipe.errors(output, lander.actual);
    assert.equal(mae, control.mae);
    assert.ok(Math.abs(mse - control.mse) < 1e-5);
    assert.equal(
      pipe.verify(edit).every(([ok]) => ok),
      control.convert && control.reorder && control.scale,
    );
  }
});
test("Schema and range guards reject bad telemetry before prediction", () => {
  for (const x of [
    [],
    [5, 300],
    [[null, 300]],
    [[5, 300, 1]],
    [[Infinity, 1]],
    [["5", 300]],
  ])
    assert.throws(() => pipe.normalize(x));
  assert.throws(() =>
    pipe.fit([
      [0, 1],
      [0, 2],
    ]),
  );
  assert.throws(() => pipe.normalize([[300, 5]], ["height", "speed"]));
  assert.throws(() =>
    pipe.normalize([[5, 30000]], ["speed", "height"], ["m/s", "cm"]),
  );
  assert.throws(() =>
    pipe.parse(adapter.replace("[[speed, height]]", "[speed, height]")),
  );
  assert.throws(() => pipe.parse(adapter + "\nprint(0)"));
  assert.equal(
    pipe
      .verify(adapter.replace("speed, height", "speed, speed"))
      .every(([ok]) => ok),
    false,
  );
});
test("Unit equivalence on fresh rows uses frozen training ranges", () => {
  const stats = pipe.fit(lander.training);
  assert.deepEqual(stats.low, lander.model.low);
  assert.deepEqual(stats.span, lander.model.span);
  for (const [speed, height] of [
    [4, 215],
    [19, 120],
    [0, 500],
    [2, 650],
  ]) {
    assert.deepEqual(
      pipe.processPacket([height * 100, speed], pipe.parse(adapter)).scaled,
      pipe.normalize([[speed, height]])[0],
    );
  }
  assert.equal(pipe.steps({ trace: "broken" }).at(-1).output, "120042");
  assert.equal(pipe.steps({ trace: "fixed" }).at(-1).output, "7.0");
});
test("Outlier error and input compatibility", () => {
  const { mae, mse } = pipe.errors(
    lander.controls.at(-1).output,
    [8, 5, 8, 21],
  );
  assert.deepEqual({ mae, mse }, lander.outlier);
  for (const [p, y] of [
    [[], []],
    [[0], [1, 2]],
    [[NaN], [1]],
    [[1], [null]],
  ])
    assert.throws(() => pipe.errors(p, y));
});

import * as clue from "../public/clue.js";
import circuit from "../public/clue.json" with { type: "json" };
test("tree replay agrees with all sklearn refits", () => {
  for (const model of circuit.models) {
    assert.deepEqual(
      [circuit.valid, circuit.swap].map(
        (x) => clue.score(x, model).predictions,
      ),
      model.predictions,
    );
  }
  for (const rows of [[], [[1]], circuit.valid.map(() => [null, 1])])
    assert.throws(() => clue.score(rows));
});
test("ten permutations agree with recorded scorer", () => {
  assert.deepEqual(
    [0, 1].map((j) => clue.trial(j).drops),
    circuit.drops,
  );
  assert.equal(clue.trial(0).mean, 48);
  assert.equal(clue.trial(1).max, 0);
});
test("selection requires valid Python indexes and a single assignment", () => {
  for (const body of [
    "cols = []",
    "cols = [1,1]",
    "cols=[2]",
    "cols=[1];print(1)",
    "cols=[1,0]",
    "cols = [0.1]",
  ])
    assert.throws(() => clue.parse(body));
  assert.deepEqual(clue.parse("cols=[ 1 ]").features, ["low_grip"]);
});
test("clue completion tied to tested edit, both experiments and valid math", () => {
  const c = {
    notes: {
      prediction: "a",
      diagnosis: "b",
      explanation: "c",
      mean: "48",
      width: "20",
    },
    traced: true,
    mode: 2,
    experiments: [],
    tests: [],
    step: 0,
  };
  clue.initialize(c);
  const act = (a) => clue.action(c, a);
  act("clueTests");
  assert.equal(c.tests[0].ok, false);
  c.body = c.notes.edit = "cols=[1]";
  act("clueTests");
  act("logClue");
  act("clueFinish");
  assert.equal(c.done, false);
  act("column1");
  act("logClue");
  act("clueFinish");
  assert.equal(c.done, true);
  clue.restore(c);
  assert.equal(c.done, true);
  c.body = c.notes.edit = "cols=[0]";
  clue.restore(c);
  assert.equal(c.done, false);
  c.repeat = 5;
  assert.throws(() => clue.restore(c));
});

import * as flare from "../public/flare.js";
import sun from "../public/flare.json" with { type: "json" };
test("all solar penalties, bin rates and Brier means match Python", () => {
  for (const key of ["validation", "test"]) {
    const rows = sun.panels[key];
    for (const [i, panel] of [rows, flare.calibrate(rows)].entries()) {
      const expected = sun.controls[key][i],
        result = flare.summary(panel);
      assert.deepEqual(result.losses, expected.squared);
      assert.deepEqual(
        flare.summary(panel, flare.parse("loss = error")).losses,
        expected.signed,
      );
      result.bins.forEach((b, j) => {
        const [count, mean, rate] = expected.bins[j];
        assert.equal(b.n, count);
        assert.equal(b.rate, rate);
        if (count) assert.ok(Math.abs(b.mean - mean) < 1e-12);
        else assert.equal(b.mean, null);
      });
      assert.ok(Math.abs(result.average - expected.brier) < 1e-12);
    }
  }
});
test("bin edges, empty fallback and calibration independent of evaluated outcomes", () => {
  const rows = [
    [0, 0],
    [0.25, 0],
    [0.5, 1],
    [0.75, 0],
    [1, 1],
  ];
  assert.deepEqual(
    flare.summary(rows).bins.map((b) => b.n),
    [1, 1, 1, 2],
  );
  const calibrated = flare.calibrate(rows);
  assert.deepEqual(
    calibrated.map((r) => r[0]),
    [0, 0.25, 0.7, 0.8, 0.8],
  );
  assert.deepEqual(
    flare.calibrate(rows.map(([p, y]) => [p, 1 - y])).map((r) => r[0]),
    calibrated.map((r) => r[0]),
  );
});
test("probability and expression guards", () => {
  for (const rows of [
    [],
    [[1]],
    [[1, 2]],
    [[true, 0]],
    [[1.01, 1]],
    [[-0.01, 0]],
    [[NaN, 0]],
    [[Infinity, 0]],
  ])
    assert.throws(() => flare.summary(rows));
  for (const body of [
    "loss=0",
    "loss=error^2",
    "loss=error**2;print(1)",
    "loss=error**3",
  ])
    assert.throws(() => flare.parse(body));
  assert.equal(flare.steps({ trace: "broken" }).at(-1).output, 0.9);
  assert.equal(
    flare.steps({ trace: "proposal", body: "loss=error * error" }).at(-1)
      .output,
    0.81,
  );
});
test("seal until verified repair, both validation runs and prediction", () => {
  const c = {
    notes: {
      prediction: "a",
      diagnosis: "b",
      low: "70",
      high: "80",
      pair: ".485",
    },
    mode: 2,
    experiments: [],
    traced: true,
    tests: [],
    step: 0,
  };
  flare.initialize(c);
  const act = (a) => flare.action(c, a);
  act("flareTests");
  assert.equal(c.tests[0].ok, false);
  act("logFlare");
  act("adjustFlare");
  act("logFlare");
  act("releaseFlare");
  assert.equal(c.released, false);
  c.body = c.notes.edit = "loss=error**2";
  act("flareTests");
  act("releaseFlare");
  assert.equal(c.released, false);
  c.notes.forecast = "c";
  act("releaseFlare");
  assert.equal(c.released, true);
  act("flareFinish");
  assert.equal(c.done, undefined);
  c.notes.explanation = "d";
  act("flareFinish");
  flare.restore(c);
  assert.equal(c.done, true);
  c.mode = 3;
  assert.throws(() => flare.restore(c));
});

import * as drift from "../public/drift.js";
import coast from "../public/drift.json" with { type: "json" };
test("coastal scenarios and traces reproduce Python with delayed labels", () => {
  assert.deepEqual(coast.rows.map(drift.inspect), coast.controls);
  for (const s of coast.controls) {
    assert.equal(
      drift.parse("accuracy = correct / known if known else None")(s),
      s.accuracy,
    );
    assert.equal(
      drift.parse("accuracy = correct / total if total else None")(s),
      s.broken,
    );
  }
  assert.equal(drift.steps({ trace: "broken" }).at(-1).output, 0.35);
  assert.equal(drift.steps({ trace: "fixed" }).at(-1).output, 0.7);
});
test("reject malformed readings and invalid guard syntax", () => {
  for (const r of [
    [],
    [[1]],
    [[0, 0, 1]],
    [[null, 1]],
    [[1, 2]],
    [[true, 1]],
    [[1, false]],
  ])
    assert.throws(() => drift.inspect(r));
  for (const b of [
    "accuracy = .7",
    "accuracy = correct / known",
    "accuracy = correct / known if known else 0",
    "accuracy = correct / known if known else None; print(0)",
  ])
    assert.throws(() => drift.parse(b));
  assert.throws(
    () =>
      drift.parse("accuracy=correct/known if total else None")(
        coast.controls[5],
      ),
    /ZeroDivisionError/,
  );
});
test("alerts require full labels and include the threshold boundary", () => {
  const s = coast.controls;
  assert.equal(drift.alertFor(s[4], 5), "Wait for labels");
  assert.equal(drift.alertFor(s[5], 5), "Wait for labels");
  assert.equal(drift.alertFor(s[1], 15), "Watch");
  assert.equal(drift.alertFor(s[3], 15), "Investigate");
  assert.equal(drift.alertFor(s[3], 45), "Watch");
  assert.equal(drift.alertFor({ ...s[0], accuracy: 0.9 }, 5), "Investigate");
  assert.throws(() => drift.alertFor(s[0], -1));
});
test("only the correct divisor and guard pass the drift workshop", () => {
  const c = {
    notes: {
      before: "25",
      after: "75",
      partial: "70",
      prediction: "p",
      diagnosis: "d",
      explanation: "e",
      follow: "f",
    },
    experiments: [],
    tests: [],
    mode: 2,
    traced: true,
    step: 0,
  };
  drift.initialize(c);
  const act = (a) => drift.action(c, a);
  for (const divisor of ["total", "known"])
    for (const guard of ["total", "known"]) {
      c.body = c.notes.edit =
        "accuracy = correct / " + divisor + " if " + guard + " else None";
      act("driftTests");
      assert.equal(c.tests.at(-1).ok, divisor === "known" && guard === "known");
    }
  act("logDrift");
  for (const x of ["changeMix", "changeLink", "changeMix"]) {
    act(x);
    act("logDrift");
  }
  act("arrival");
  act("driftFinish");
  assert.equal(c.done, false);
  act("trigger15");
  act("driftFinish");
  drift.restore(c);
  assert.equal(c.done, true);
  act("arrival");
  assert.equal(c.done, false);
  c.scenario = 4;
  assert.throws(() => drift.restore(c));
});

import * as brain from "../public/brain.js";
import arm from "../public/brain.json" with { type: "json" };
test("all scalar edits agree with SGD and wrong sign control", () => {
  for (const s of arm.checks) {
    assert.equal(brain.parse("updated=weight + gradient * rate")(s), s.broken);
    assert.ok(
      Math.abs(brain.parse("updated=weight-rate*gradient")(s) - s.updated) <
        1e-10,
    );
  }
  assert.equal(brain.steps({ trace: "broken" }).at(-1).output, 0);
  assert.equal(brain.steps({ trace: "fixed" }).at(-1).output, 2);
});
test("reject unsupported edits and stop overflow", () => {
  for (const body of [
    "updated = 2",
    "updated=weight-rate*gradient;print(1)",
    "weight = updated",
  ])
    assert.throws(() => brain.parse(body));
  assert.throws(
    () =>
      brain.parse("updated = weight - rate * gradient")({
        weight: 1,
        rate: 1e308,
        gradient: -10,
      }),
    /Nonfinite/,
  );
});
test("activation inspection distinguishes persistent and late silence", () => {
  for (const run of arm.runs.slice(0, 3))
    assert.deepEqual(brain.silent(run), [false, false, true]);
  assert.deepEqual(arm.runs[2].frames.at(-1).active, [0, 0, 0]);
});
test("require tested update, logged runs, activity diagnosis and safe replay bounds", () => {
  const c = {
    notes: {
      loss: "4",
      gradient: "-4",
      updated: "2",
      prediction: "p",
      diagnosis: "d",
      explanation: "e",
      unit: "3",
    },
    mode: 2,
    experiments: [],
    tests: [],
    traced: true,
    step: 0,
  };
  brain.initialize(c);
  const act = (a) => brain.action(c, a);
  act("brainTests");
  assert.equal(c.tests[0].ok, false);
  c.body = c.notes.edit = "updated=weight-gradient*rate";
  act("brainTests");
  act("brainFinish");
  assert.equal(c.done, false);
  for (let i = 0; i < 4; i++) {
    act("rate" + i);
    act("lastFrame");
    act("later");
    act("logBrain");
  }
  assert.equal(c.frame, 0);
  act("brainFinish");
  brain.restore(c);
  assert.equal(c.done, true);
  c.frame = 1;
  assert.throws(() => brain.restore(c));
});

import * as attr from "../public/attribution.js";
import flights from "../public/attribution.json" with { type: "json" };
test("local and global attributions match Python SHAP under both backgrounds", () => {
  flights.backgrounds.forEach((bg, i) => {
    const group = flights.audit[i];
    assert.deepEqual(attr.globalMean(bg), group.importance);
    flights.flights.forEach((row, j) => {
      const s = attr.explain(row, bg);
      assert.deepEqual(s.parts, group.contributions[j]);
      assert.equal(s.base, group.base);
      assert.equal(s.output, group.outputs[j]);
      assert.equal(attr.parse("total = cargo + distance + base")(s), s.output);
    });
  });
  assert.equal(attr.steps({ trace: "broken" }).at(-1).output, 26);
  assert.equal(attr.steps({ trace: "fixed" }).at(-1).output, 22);
});
test("feasible loads and every supported flight preserve additivity", () => {
  flights.backgrounds.forEach((bg, i) => {
    for (let km = 1; km <= 6; km++)
      for (let load = 0; load <= 2; load++) {
        const s = attr.explain([km, load], bg);
        assert.equal(s.base + s.parts[0] + s.parts[1], s.output);
        if (km === 2) {
          assert.equal(s.output, flights.trials[i].outputs[load]);
          assert.deepEqual(s.parts, flights.trials[i].contributions[load]);
        }
      }
  });
});
test("reject malformed inputs, backgrounds and edits", () => {
  for (const r of [
    [],
    [2],
    [1, 1, 1],
    [0, 2],
    [7, 1],
    [2, 3],
    [2, -1],
    [2, 1.5],
    [1, true],
  ])
    assert.throws(() => attr.predict(r));
  assert.throws(() => attr.explain([1, 0], []));
  for (const b of [
    "total=22",
    "total=base+base+cargo",
    "total = base + distance + cargo; print(22)",
    "total = base + abs(distance + cargo)",
  ])
    assert.throws(() => attr.parse(b));
});
test("a one-flight repair fails and comparisons are required before completion", () => {
  const c = {
    notes: {
      baseline: "20",
      km: "-2",
      packs: "4",
      fleet: "4",
      prediction: "p",
      diagnosis: "d",
      explanation: "e",
    },
    mode: 2,
    experiments: [],
    tests: [],
    traced: true,
    step: 0,
  };
  attr.initialize(c);
  const act = (a) => attr.action(c, a);
  c.body = c.notes.edit = "total = base + distance + abs(cargo)";
  act("attrTests");
  assert.equal(c.tests.at(-1).ok, false);
  c.body = c.notes.edit = "total = base + distance + cargo";
  act("attrTests");
  act("logAttr");
  act("bg1");
  act("logAttr");
  act("attrFinish");
  assert.equal(c.done, false);
  act("bg0");
  act("load1");
  act("logAttr");
  act("attrFinish");
  attr.restore(c);
  assert.equal(c.done, true);
  c.load = 3;
  assert.throws(() => attr.restore(c));
});

import * as release from "../public/regression.js";
import sky from "../public/regression.json" with { type: "json" };
const boundary =
  "@pytest.fixture\ndef edge():\n    return 70\n\ndef test_edge(edge):\n    assert keep(edge) == True";
test("release decisions and boundary assertions agree with Python and pytest", () => {
  for (const b of sky.builds) {
    const body = "return score " + b.operator + " 70";
    const r = release.evaluate(body, boundary);
    assert.equal(r.percent, b.percent);
    assert.equal(r.green, b.exit === 0);
    assert.deepEqual(
      sky.scores.map((x) => Number(release.parse(body)(x))),
      b.guesses,
    );
  }
  assert.equal(release.steps({ trace: "broken" }).at(-1).output, false);
  assert.equal(release.steps({ trace: "fixed" }).at(-1).output, true);
});
test("regression rejects malformed tests and weak assertions", () => {
  for (const src of [
    boundary.replace("    return", "return"),
    boundary.replace("70", "070"),
    boundary.replace("==", "="),
    boundary.replace("edge():", "edge()"),
    boundary + "\nprint(0)",
  ])
    assert.throws(() => release.readSpec(src));
  for (const src of [
    "return True",
    "return score >= 070",
    "return score >= 70; print(0)",
  ])
    assert.throws(() => release.parse(src));
  for (const src of [
    boundary.replace("True", "False"),
    boundary.replace("70", "71"),
  ])
    assert.equal(release.evaluate("return score >= 70", src).ok, false);
});
test("release tests check the full integer contract", () => {
  for (const op of [">", ">=", "<", "<=", "=="])
    for (let i = 0; i <= 100; i++) {
      const valid = (op === ">" && i === 69) || (op === ">=" && i === 70);
      assert.equal(
        release.evaluate("return score " + op + " " + i, boundary).ok,
        valid,
      );
    }
});
test("no skipping rollback or promotion after a failed test", () => {
  const c = {
    notes: {
      old: "90",
      new: "80",
      drop: "10",
      prediction: "p",
      diagnosis: "d",
      explanation: "e",
    },
    mode: 2,
    experiments: [],
    tests: [],
    traced: true,
    step: 0,
  };
  release.initialize(c);
  const act = (a) => release.action(c, a);
  act("promote");
  assert.equal(c.stage, 0);
  act("rollback");
  act("promote");
  assert.equal(c.stage, 1);
  act("smoke");
  act("regTests");
  act("promote");
  assert.equal(c.stage, 2);
  c.notes.spec = boundary;
  c.notes.edit = c.body = "return score >= 70";
  act("regTests");
  act("promote");
  act("regFinish");
  release.restore(c);
  assert.equal(c.done, true);
  c.notes.spec = boundary.replace("70", "71");
  assert.throws(() => release.restore(c));
});

import * as inv from "../public/investigator.js";
import controls from "../public/investigator.json" with { type: "json" };
function transferCase(id) {
  const c = {
    id,
    mode: 2,
    notes: {},
    tests: [],
    experiments: [],
    help: 0,
    step: 0,
    trace: "broken",
    done: false,
  };
  inv.initialize(c);
  return c;
}
const fixes = {
  14: "height = mm / 10\nwarn = height >= 30",
  15: "penalty = abs(error)\nmetric = total / known if known else None",
};
for (const [id, key] of [
  [14, "snow"],
  [15, "game"],
]) {
  test(key + " replay matches every Python control", () => {
    const c = transferCase(id);
    for (const bits of ["00", "10", "01", "11"]) {
      const src = c.body
        .split("\n")
        .map((line, i) => (bits[i] === "1" ? fixes[id].split("\n")[i] : line))
        .join("\n");
      assert.deepEqual(
        controls[key].map(inv.parse(src, id)),
        controls.controls[bits][key],
      );
      assert.equal(inv.verify(id, src).every(Boolean), bits === "11");
    }
    assert.equal(inv.steps(c).length, id === 14 ? 12 : 14);
  });
  test(
    key +
      " requires two predictions, both isolated repairs and independent verification",
    () => {
      const c = transferCase(id),
        act = (a) => inv.action(c, a);
      act("probe0");
      assert.equal(c.experiments.length, 0);
      Object.assign(c.notes, {
        theory: "t",
        alternative: "a",
        forecast: "first",
        observed: "o",
        diagnosis: "d",
        explanation: "e",
        answer: id === 14 ? "45" : "4",
      });
      act("probe0");
      act("probe1");
      assert.equal(c.experiments.length, 1);
      c.notes.forecast = "second";
      act("probe1");
      c.traced = true;
      c.body = c.notes.edit = fixes[id];
      act("invTests");
      act("one0");
      assert.equal(c.trials.length, 0);
      c.notes.trial = "prediction";
      act("one0");
      act("invFinish");
      assert.equal(c.done, false);
      c.notes.trial = "second";
      act("one1");
      act("invFinish");
      assert.equal(c.done, false);
      c.notes.custom = id === 14 ? "305" : "-6";
      c.notes.expected = id === 14 ? "True" : "4";
      act("ownTest");
      act("invFinish");
      inv.restore(c);
      assert.equal(c.done, true);
      const review = () => inv.review(c, String, String);
      assert.match(review(), /Transfer awaiting/);
      c.help = 1;
      assert.match(review(), /Supported attempt/);
      c.help = 0;
      c.replay = true;
      assert.match(review(), /Repeat attempt/);
      c.mode = 3;
      act("invFinish");
      assert.equal(c.done, false);
      c.checks[0].ok = false;
      assert.throws(() => inv.restore(c));
    },
  );
}
test("transfer guards reject malformed edits, missing labels and invalid custom values", () => {
  for (const id of [14, 15]) {
    assert.throws(() => inv.parse(fixes[id] + "\nprint(0)", id));
    assert.throws(() => inv.parse("x=1", id));
  }
  assert.throws(() => inv.parse(fixes[14], 14)(-1));
  assert.throws(() => inv.parse(fixes[15], 15)([true]));
  assert.throws(
    () => inv.verify(15, fixes[15].replace("if known", "if count")),
    /ZeroDivisionError/,
  );
});

import * as flight from "../public/qualification.js";
import flightControls from "../public/qualification.json" with { type: "json" };
const flightCandidate = "alert = score >= 70\nhit = alert and actual";
function flightAttempt(body = flightCandidate) {
  const c = {
    id: 16,
    mode: 2,
    help: 0,
    tests: [],
    experiments: [],
    trace: "broken",
    step: 0,
    notes: {},
  };
  flight.initialize(c);
  c.traced = true;
  c.body = body;
  Object.assign(c.notes, {
    edit: body,
    theory: "Receiver",
    other: "Code",
    analysis: "Drill counted",
    diagnosis: "OR",
    count: "2",
    observed: "B drill",
    reason: "boundary",
    limits: "small",
    recommend: "hold",
  });
  for (const i of [0, 1]) {
    c.notes.prediction = "Expect threshold";
    flight.action(c, "instrument" + i);
    c.notes.predict = "count changes";
    flight.action(c, "solo" + i);
  }
  flight.action(c, "validate");
  return c;
}
test("flight interpreter matches both Python recordings including trace totals", () => {
  for (const set of Object.values(flightControls)) {
    assert.deepEqual(flight.run(flightCandidate, set).rows, set.fixed);
    assert.deepEqual(
      flight.run("alert = score > 70\nhit = alert or actual", set).rows,
      set.original,
    );
  }
  const c = flightAttempt();
  assert.equal(flight.steps(c).at(-1).output, 4);
  c.trace = "proposal";
  assert.equal(flight.steps(c).at(-1).output, 2);
  assert.throws(() => flight.parse("alert = True\nhit = True"));
  assert.throws(() => flight.parse(flightCandidate)(70, 1));
});
test("quiet negative catches equality despite green validation and stays locked", () => {
  const c = flightAttempt(flightCandidate.replace("and", "=="));
  assert.ok(c.tests[0].ok);
  flight.action(c, "seal");
  assert.ok(c.locked);
  flight.action(c, "qaFinish");
  assert.equal(c.done, false);
  assert.equal(flight.action(c, "validate"), undefined);
  assert.match(
    flight.reopen(flight.file(c))["Verification results"],
    /hold release/,
  );
  assert.deepEqual(flight.levels(c), [4, 4, 0, 4]);
});
test("lock requires current validation, trace, isolated runs and assessed mode", () => {
  for (const overrides of [
    { body: "" },
    { trials: [] },
    { tests: [] },
    { mode: 3 },
    { traced: false },
    { experiments: [] },
  ]) {
    const c = Object.assign(flightAttempt(), overrides);
    flight.action(c, "seal");
    assert.equal(c.locked, false);
    assert.throws(() => flight.file(c));
  }
});
test("audit round trip checks results and records assistance and repeats", () => {
  for (const [changes, label] of [
    [{}, "Independent"],
    [{ help: 1 }, "Supported"],
    [{ replay: true }, "Repeat"],
  ]) {
    const c = Object.assign(flightAttempt(), changes);
    flight.action(c, "seal");
    flight.action(c, "qaFinish");
    assert.equal(c.done, true);
    assert.equal(c.assessment, label);
    assert.deepEqual(flight.levels(c), [4, 4, 4, 4]);
    assert.deepEqual(flight.reopen(flight.file(c)), flight.report(c));
    const raw = JSON.parse(flight.file(c));
    raw.audit["Verification results"] = "false claim";
    assert.throws(() => flight.reopen(JSON.stringify(raw)));
  }
});
test("only one of fifteen supported flight policies passes both manifests", () => {
  const valid = [],
    final = [];
  for (const threshold of [">", ">=", "==", "<", "<="]) {
    for (const join of ["and", "or", "=="]) {
      const body =
        "alert = score " + threshold + " 70\nhit = alert " + join + " actual";
      const c = flightAttempt(body);
      if (!flight.run(body).ok) continue;
      valid.push(body);
      flight.action(c, "seal");
      if (flight.run(body, flightControls.final).ok) final.push(body);
    }
  }
  assert.equal(valid.length, 2);
  assert.deepEqual(final, [flightCandidate]);
});
test("flight backup rejects stale claims and keeps the original evidence intact", () => {
  const c = flightAttempt();
  flight.action(c, "seal");
  flight.action(c, "qaFinish");
  const copy = structuredClone(c);
  copy.tests[0].ok = false;
  flight.restore(copy);
  assert.equal(copy.tests[0].ok, true);
  assert.equal(copy.done, true);
  for (const patch of [
    { support: true },
    { experiments: ["0same", "0duplicate"] },
    { plan: null },
    { trials: [] },
    { body: "alert = score > 70\nhit = alert or actual" },
  ]) {
    assert.throws(() => flight.restore({ ...structuredClone(c), ...patch }));
  }
});

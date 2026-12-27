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

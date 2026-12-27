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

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

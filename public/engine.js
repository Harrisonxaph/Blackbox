export function validate(p, a) {
  if (!Array.isArray(p) || !Array.isArray(a)) throw Error("Supply two lists.");
  if (p.length !== a.length)
    throw Error("Lengths differ. Each prediction needs one observation.");
  if (!p.length) throw Error("Empty sample. Division by zero has no accuracy.");
  if ([...p, ...a].some((x) => x !== 0 && x !== 1))
    throw Error("Use binary labels 0 or 1 only.");
}
export function score(p, a) {
  validate(p, a);
  return p.filter((x, i) => x === a[i]).length;
}
// Closed grammar. Interpret only comparisons between list items or integer literals.
export function parse(source) {
  const lines = source.trimEnd().split("\n");
  const conditional = lines.length === 2;
  if (lines.length > 2)
    throw Error("Use one counter line, optionally under one if line.");
  const last = lines.at(-1),
    space = conditional ? 8 : 4;
  if (last.search(/\S/) !== space || last.includes("\t"))
    throw Error(
      "IndentationError · Use four spaces inside the loop and four more inside a condition.",
    );
  const add = last.trim().match(/^correct\s*(\+=|=)\s*([0-9])$/);
  if (!add)
    throw Error(
      "Check the counter. This lab accepts correct += digit or correct = digit.",
    );
  let check = null;
  if (conditional) {
    if (!/^    if +/.test(lines[0]) || !lines[0].endsWith(":"))
      throw Error(
        "SyntaxError · Start with four spaces and if, then finish the condition with a colon.",
      );
    const terms = lines[0]
      .slice(6, -1)
      .trim()
      .split(/\s*(==|!=|>=|<=|<|>)\s*/);
    if (terms.length !== 3)
      throw Error("Compare two items. A single = assigns a value.");
    function operand(word) {
      if (/^[01]$/.test(word)) return () => Number(word);
      const item = word.match(/^(predictions|actual)\[(i|\d)\]$/);
      if (!item)
        throw Error(
          "Check names and brackets. Use predictions or actual with [i] or a digit.",
        );
      return (p, a, i) => {
        const n = item[2] === "i" ? i : Number(item[2]);
        if (n >= p.length)
          throw Error("IndexError · Position " + n + " is outside this list.");
        return (item[1] === "actual" ? a : p)[n];
      };
    }
    const left = operand(terms[0]),
      right = operand(terms[2]);
    check = (p, a, i) => {
      const x = left(p, a, i),
        y = right(p, a, i);
      return {
        "==": x === y,
        "!=": x !== y,
        "<": x < y,
        ">": x > y,
        "<=": x <= y,
        ">=": x >= y,
      }[terms[1]];
    };
  }
  return { check, update: (n) => (add[1] === "=" ? 0 : n) + Number(add[2]) };
}
export function simulate(source, p, a) {
  validate(p, a);
  const { check, update } = parse(source);
  let correct = 0,
    i = null,
    accuracy = null;
  const steps = [];
  function record(line, condition = null, output = null) {
    steps.push({ line, i, correct, condition, accuracy, output });
  }
  record(1);
  for (let j = 0; j < p.length; j++) {
    i = j;
    record(2);
    if (check) {
      const pass = check(p, a, i);
      record(3, pass);
      if (!pass) continue;
    }
    correct = update(correct);
    record(check ? 4 : 3);
  }
  record(2);
  accuracy = correct / p.length;
  record(check ? 5 : 4);
  record(
    check ? 6 : 5,
    null,
    Number.isInteger(accuracy) ? accuracy.toFixed(1) : String(accuracy),
  );
  return steps;
}
export function verify(source, p, a) {
  const tests = [
    ["Case", p, a],
    ["All correct", [0, 1], [0, 1]],
    ["All incorrect", [1, 0], [0, 1]],
    ["Mixed", [0, 1, 1, 0], [1, 1, 1, 1]],
    ["Single", [0], [0]],
    ["Single miss", [1], [0]],
    ["Empty", [], []],
    ["Unequal", [1], [0, 1]],
    ["Invalid", [2], [1]],
  ];
  parse(source);
  return tests.map(([name, x, y]) => {
    let expected;
    try {
      expected = score(x, y);
    } catch {
      expected = null;
    }
    try {
      const steps = simulate(source, x, y);
      const actual = steps.at(-1).correct;
      return {
        name,
        x,
        y,
        expected,
        actual,
        ok:
          actual === expected &&
          x.every(
            (_, j) =>
              steps.filter((s) => s.i === j).at(-1).correct ===
              score(x.slice(0, j + 1), y.slice(0, j + 1)),
          ),
      };
    } catch (e) {
      return { name, x, y, expected, actual: e.message, ok: expected === null };
    }
  });
}

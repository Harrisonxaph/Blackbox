"""Build offline post-instruction snapshots with CPython's line tracer."""
import json
import sys
import io
from contextlib import redirect_stdout
from pathlib import Path

BROKEN = """correct = 0
for i in range(len(predictions)):
    correct += 1
accuracy = correct / len(predictions)
print(accuracy)"""
FIXED = BROKEN.replace("    correct", "    if predictions[i] == actual[i]:\n        correct")


def record(source, p, a):
    if not p or len(p) != len(a) or any(type(v) is not int or v not in (0, 1) for v in p+a):
        raise ValueError("Nonempty equal-length binary lists required")
    steps = []
    output = io.StringIO()
    previous = None

    def trace(frame, event, arg):
        nonlocal previous
        if frame.f_code.co_filename != "case.py":
            return None
        if event in ("line", "return"):
            if previous:
                state = frame.f_locals
                steps.append(dict(line=previous, i=state.get("i"), correct=state["correct"],
                                  condition=frame.f_lineno == 4 if previous == 3 and "    if " in source else None,
                                  accuracy=state.get("accuracy"), output=output.getvalue().strip() or None))
            previous = frame.f_lineno
        return trace

    old = sys.gettrace()
    try:
        with redirect_stdout(output):
            sys.settrace(trace)
            exec(compile(source, "case.py", "exec"), dict(predictions=p, actual=a))
    finally:
        sys.settrace(old)
    return steps


if __name__ == "__main__":
    cases = []
    for p, a in [([1,0,1,1,0], [1,0,0,1,1]), ([0,1,0,0,1,1], [1,1,0,1,1,0])]:
        source = FIXED.replace("actual[i]", "predictions[i]") if cases else BROKEN
        cases.append(dict(original=source, p=p, a=a, broken=record(source,p,a), fixed=record(FIXED,p,a)))
    Path("public/data.json").write_text(json.dumps(dict(cases=cases, original=BROKEN, reference=FIXED)))

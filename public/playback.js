export function playback(c, { btn, speed, timer, esc }, history, warning) {
  const s = history[c.step],
    end = c.step === history.length - 1 ? "disabled" : "";
  return `<div class="actions">${btn("broken", "Original", c.trace === "broken" ? "selected" : "")}${btn("proposal", "My edit", c.trace === "proposal" ? "selected" : "")}${c.help === 4 ? btn("fixed", "Reference") : ""}</div>
 <div class="trace">${history.map((t) => btn("line" + t.line, (c.points.includes(t.line) ? "● " : "  ") + t.line + "  " + esc(t.src), s === t ? "current" : "", "aria-pressed=" + c.points.includes(t.line))).join("")}</div>
 <div class="actions">${btn("restart", "Restart")}${btn("back", "Back", "", c.step ? "" : "disabled")}${btn("step", "Step →", "primary", end)}${btn("run", timer ? "Pause" : "Run", "", end)}<select id="speed" aria-label="Execution speed">${[1600, 900, 400].map((x, i) => '<option value="' + x + '" ' + (x === speed ? "selected" : "") + ">" + ["Slow", "Normal", "Fast"][i] + "</option>").join("")}</select></div>
 <p role="status">${s.info}</p>${warning}
 <details><summary>Execution history</summary>${history
   .slice(0, c.step + 1)
   .map((t, i) => btn("jump" + i, t.line + " · " + t.info))
   .join("")}</details>
`;
}

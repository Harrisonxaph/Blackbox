const { chromium, webkit } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;
const assert = require("node:assert/strict");
const ref = require("../public/data.json")
  .reference.split("\n")
  .slice(2, 4)
  .join("\n");
async function run(engine, executablePath) {
  const b = await engine.launch({ executablePath });
  try {
    const ctx = await b.newContext({ reducedMotion: "reduce" });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4500);
    await p.goto("http://127.0.0.1:8100/");
    const click = (a) => p.locator('[data-action="' + a + '"]').click();
    const go = async (k) => {
      if (await p.isVisible("#menu")) await p.click("#menu");
      await p.locator('nav [data-go="' + k + '"]').click();
    };
    const note = (k, v) => p.fill('[data-note="' + k + '"]', v);
    const content = () => p.innerText("main");
    await p.waitForSelector(".hero");
    assert.equal(
      await p
        .locator(".primary")
        .evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    );
    for (const width of [375, 390, 430, 768, 820, 1024, 1440, 844]) {
      await p.setViewportSize({ width, height: width === 844 ? 390 : 980 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "desk " + width,
      );
      if (engine === chromium && [390, 1440].includes(width))
        await p.screenshot({ path: "docs/" + width + ".png", fullPage: true });
    }
    await p.setViewportSize({ width: 390, height: 844 });
    async function audit() {
      if (engine !== chromium) return;
      const report = await new AxeBuilder({ page: p }).analyze();
      assert.deepEqual(
        report.violations.map((v) => v.id),
        [],
      );
    }
    await audit();
    await p.focus(".primary");
    await p.keyboard.press("Enter");
    await p.waitForSelector("[data-action=next]");
    for (let i = 0; i < 6; i++) await click("next");
    await p.click("main .primary");
    for (const [i, v] of ["Match", "Match", "Miss", "Match", "Miss"].entries())
      await p.selectOption('[data-mark="' + i + '"]', v);
    await click("check");
    assert.match(await content(), /All verdicts/);
    await note("percent", "60");
    await click("flip2");
    await p.click("main .primary");
    await note("prediction", "1.0");
    await note("hypothesis", "counter");
    await click("line3");
    await p.selectOption("#speed", "400");
    await click("run");
    await p.waitForFunction(
      () => document.querySelector("[data-action=run]").textContent === "Run",
    );
    assert.match(await content(), /Step 3 /);
    await click("back");
    await click("step");
    await click("line3");
    await click("run");
    await click("run");
    await click("restart");
    for (let j = 0; j < 6; j++) await click("step");
    assert.match(await content(), /First divergence/);
    await audit();
    await go("Repair");
    await click("verify");
    assert.match(await content(), /failed checks/);
    for (let i = 0; i < 3; i++) {
      await click("hint");
      assert.doesNotMatch(await content(), /CPython reference/);
    }
    await click("hint");
    assert.match(await content(), /CPython reference/);
    await p.fill("#body", ref);
    await click("verify");
    assert.match(await content(), /Verified on/);
    await note("diagnosis", "incremented on misses");
    await note("explanation", "The guesses stayed fixed.");
    await click("close");
    assert.match(await content(), /Case saved/);
    await audit();
    for (const width of [375, 390, 430, 768, 820, 1024, 1440]) {
      await p.setViewportSize({ width, height: 820 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "repair " + width,
      );
    }
    await p.reload();
    await p.waitForSelector("#body");
    assert.equal(await p.inputValue("#body"), ref);
    await p.click("#settings");
    const dl = p.waitForEvent("download");
    await click("export");
    const file = await (await dl).path();
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /CPython reference/);
    assert.notEqual(await p.inputValue("#body"), ref);
    await p.click("#settings");
    p.once("dialog", (d) => d.accept());
    await p.setInputFiles("#import", file);
    await p.waitForFunction(() => JSON.parse(localStorage.bb07).current.done);
    await go("Challenges");
    await click("transfer");
    await go("Repair");
    assert.doesNotMatch(await content(), /CPython reference/);
    await click("verify");
    assert.match(await content(), /failed checks/);
    await p.fill("#body", ref);
    await click("verify");
    assert.match(await content(), /Verified on/);
    await p.fill("#body", "    correct = 3");
    await click("verify");
    assert.doesNotMatch(await content(), /Verified on/);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await ctx.setOffline(true);
    await p.reload();
    await p.waitForSelector("#body");
    assert.equal(await p.inputValue("#body"), "    correct = 3");
    await go("Cases");
    await click("alarm");
    await audit();
    async function layouts(name) {
      for (const width of [375, 390, 430, 768, 820, 1024, 1440, 844]) {
        await p.setViewportSize({ width, height: width === 844 ? 390 : 940 });
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + width,
        );
        if (engine === chromium && [390, 1440].includes(width))
          await p.screenshot({
            path: "docs/" + name + width + ".png",
            fullPage: true,
          });
      }
    }
    await layouts("rover");
    await p.click("main .primary");
    await p.click("main .primary");
    await note("fp", "1");
    await note("fn", "2");
    await note("percent", "30");
    await click("audit");
    assert.match(await content(), /Counts and percentage agree/);
    await note("prediction", "False. Raising means fewer brakes.");
    await go("Debugger");
    await click("step");
    await click("step");
    assert.match(await content(), /First divergence/);
    await note("diagnosis", "Strict comparison misses equality");
    await go("Repair");
    await click("boundary");
    assert.match(await content(), /Review failed/);
    await note("edit", "score >= threshold");
    await click("boundary");
    assert.match(await content(), /Boundary checks passed/);
    await click("inspect");
    await click("step");
    await click("step");
    assert.doesNotMatch(await content(), /First divergence/);
    await go("Model");
    for (const t of [40, 80, 60]) await click("limit" + t);
    await note("choice", "80");
    await note("explanation", "Same errors but a miss costs three.");
    await click("finish");
    assert.doesNotMatch(await content(), /Case saved/);
    await note("choice", "60");
    await click("finish");
    assert.match(await content(), /Case saved/);
    await audit();
    await layouts("costs");
    await p.reload();
    await p.waitForSelector('[data-action="finish"]');
    assert.match(await content(), /Completed/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /stop = score >= threshold/);
    await note("edit", "score > threshold");
    await click("boundary");
    assert.match(await content(), /Review failed/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.equal(await p.inputValue('[data-note="edit"]'), "score > threshold");
    assert.doesNotMatch(await content(), /stop = score >= threshold/);
    await p.selectOption("#mode", "3");
    await go("Model");
    assert.match(await content(), /Practice only/);
    await go("Progress");
    assert.match(await content(), /Practice only/);
    await go("Cases");
    await click("matrix");
    await layouts("matrix");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await click("reconcile");
    assert.match(await content(), /Revisit true negatives/);
    await p.locator("summary").filter({ hasText: "Trace a total" }).click();
    await click("filter2");
    assert.match(
      await content(),
      /False negatives · 2 recordings · indexes 1, 4/,
    );
    await click("filter7");
    assert.match(
      await content(),
      /Predicted signals · 3 recordings · indexes 2, 3, 6/,
    );
    for (const [k, v] of Object.entries({
      tn: 3,
      fp: 1,
      fn: 2,
      tp: 2,
      row0: 4,
      row1: 4,
      col0: 5,
      col1: 3,
    }))
      await note(k, String(v));
    await click("reconcile");
    assert.match(await content(), /All eight counts agree/);
    await note("prediction", "It will add a false positive instead of a miss.");
    await go("Debugger");
    for (let i = 0; i < 8; i++) await click("step");
    assert.match(await content(), /First divergence at index 1/);
    await click("back");
    assert.doesNotMatch(await content(), /First divergence/);
    await click("step");
    await audit();
    await note("diagnosis", "The row and column keys are reversed.");
    await go("Repair");
    await click("matrixTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", "counts[truth][guess] = 1");
    await click("matrixTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", "counts[truth][guess] += 1");
    await click("matrixTests");
    assert.match(await content(), /Matrix checks passed/);
    await layouts("checks");
    await click("inspect");
    for (let i = 0; i < 8; i++) await click("step");
    assert.doesNotMatch(await content(), /First divergence/);
    await go("Model");
    await click("matrixFinish");
    assert.doesNotMatch(await content(), /Case saved/);
    await click("reverse1");
    await note(
      "explanation",
      "Only the report changed. The trial moves one miss to a hit. Ask what a delay costs.",
    );
    await click("matrixFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="matrixFinish"]');
    assert.match(await content(), /Completed/);
    await go("Progress");
    assert.match(await content(), /004 · Evidence Matrix/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    assert.equal(
      await p.inputValue('[data-note="edit"]'),
      "counts[guess][truth] += 1",
    );
    await go("Cases");
    await click("rescue");
    await layouts("rescue");
    await audit();
    await p.click("main .primary");
    await click("clear98");
    assert.match(await content(), /98 correct ÷ 100 sectors = 98%/);
    assert.match(await content(), /0 found ÷ 2 climbers = 0%/);
    await click("clear8");
    await p.click("main .primary");
    await click("rescueMath");
    assert.match(await content(), /clear/);
    for (const [k, v] of Object.entries({
      quietAccuracy: 90,
      quietRecall: 0,
      precision: 100,
      recall: 50,
      f1: 66.7,
    }))
      await note(k, String(v));
    await click("rescueMath");
    assert.match(await content(), /All five percentages agree/);
    await note("prediction", "1.0, because it counts the alerts.");
    await go("Debugger");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /First divergence at line 2/);
    assert.match(await content(), /Returned · 1.0/);
    await click("call0");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /Returned · None/);
    await click("call1");
    await note(
      "diagnosis",
      "Quiet ignores rare cases. Scout uses false alarms in place of misses.",
    );
    await go("Repair");
    await click("rescueTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", "total = tp + 1");
    await click("rescueTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", "total = tp + fn");
    await click("rescueTests");
    assert.match(await content(), /Function checks passed/);
    await click("inspect");
    for (let i = 0; i < 6; i++) await click("step");
    assert.match(await content(), /Printed · 0.5/);
    await go("Model");
    for (const j of [0, 1, 2]) await click("trial" + j);
    await audit();
    await layouts("dispatch");
    await note("metric", "accuracy");
    await note("detector", "Scout");
    await note(
      "explanation",
      "Sweep finds both people using five alerts. Fewer crews could limit follow-up.",
    );
    await click("rescueFinish");
    assert.doesNotMatch(await content(), /Case saved/);
    await note("metric", "recall");
    await note("detector", "Sweep");
    await click("rescueFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="rescueFinish"]');
    assert.match(await content(), /Completed/);
    await go("Progress");
    assert.match(await content(), /005 · The Forgotten Minority/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    assert.equal(await p.inputValue('[data-note="edit"]'), "total = tp + fp");
    await go("Cases");
    await click("memoriser");
    await layouts("stadium");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await click("logRun");
    await click("size16");
    await click("logRun");
    await click("size96");
    await click("candidate0");
    await click("logRun");
    await click("candidate1");
    await click("logRun");
    await layouts("curves");
    await audit();
    await note("accuracy", "70");
    await note("gap", "30");
    await click("gapCheck");
    assert.match(await content(), /Both calculations agree/);
    await note("prediction", "2 because it copies training examples.");
    await go("Debugger");
    for (let i = 0; i < 10; i++) await click("step");
    assert.match(await content(), /Printed · 2/);
    await note(
      "diagnosis",
      "Self matches inflate the score. Majority ignores the shot index.",
    );
    await go("Model");
    await click("lockModel");
    assert.equal(await p.locator('[data-action="finalTest"]').count(), 0);
    await go("Repair");
    await click("selectorTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", "scores = test");
    await click("selectorTests");
    assert.match(await content(), /test set is unavailable/);
    await note("edit", "scores = validation");
    await click("selectorTests");
    assert.match(await content(), /Selection checks passed/);
    await click("inspect");
    for (let i = 0; i < 9; i++) await click("step");
    assert.match(await content(), /Printed · 1/);
    await go("Model");
    await note(
      "reason",
      "Seven neighbours gets 34 of 40. Sampling variation can affect the gap.",
    );
    await click("lockModel");
    assert.match(await content(), /Choice locked/);
    await p.reload();
    await p.waitForSelector('[data-action="finalTest"]');
    await click("finalTest");
    const result = (await content()).match(/Final test · [^\n]+/)[0];
    await note(
      "explanation",
      "Only 40 shots. Tuning here would turn them into validation.",
    );
    await click("memoriseFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="memoriseFinish"]');
    assert.ok((await content()).includes(result));
    assert.equal(await p.locator('[data-action="finalTest"]').count(), 0);
    await p.click("#settings");
    const backup = p.waitForEvent("download");
    await click("export");
    const lockedFile = await (await backup).path();
    await click("reset");
    await p.click("#settings");
    p.once("dialog", (d) => d.accept());
    await p.setInputFiles("#import", lockedFile);
    await p.waitForFunction(() => JSON.parse(localStorage.bb07).current.done);
    await go("Model");
    assert.ok((await content()).includes(result));
    assert.equal(await p.locator('[data-action="finalTest"]').count(), 0);
    await go("Repair");
    assert.equal(await p.locator('[data-note="edit"]').count(), 0);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.equal(await p.inputValue('[data-note="edit"]'), "scores = training");
    await p.selectOption("#mode", "3");
    await go("Model");
    assert.match(await content(), /Practice only/);
    await go("Cases");
    await click("genius");
    await layouts("warehouse");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await p
      .locator("summary")
      .filter({ hasText: "Pandas duplicate mask" })
      .click();
    await click("setsplitearly");
    await click("setspliteligible");
    await audit();
    for (const [k, v] of Object.entries({
      copy: "R09",
      repeat: "R11",
      future: "R13",
      mean: "6",
    }))
      await note(k, v);
    await click("auditRows");
    assert.match(await content(), /All IDs and the training mean agree/);
    await note("prediction", "4 from the billing ticket");
    await go("Debugger");
    for (let i = 0; i < 7; i++) await click("step");
    assert.match(await content(), /First leak at line 1/);
    assert.match(await content(), /Output .int. · 4/);
    await note(
      "diagnosis",
      "Robot overlap and later rows leak. Ticket comes from the label. The centre sees new data.",
    );
    await go("Repair");
    await click("leakTests");
    assert.match(await content(), /Review failed checks/);
    const clean = 'train = eligible\nfeature = "heat"\nfit = train';
    await note(
      "edit",
      clean.replace("fit = train", "fit = pd.concat([train, valid])"),
    );
    await click("leakTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", clean);
    await click("leakTests");
    assert.match(await content(), /Pipeline checks passed/);
    await click("inspect");
    for (let i = 0; i < 7; i++) await click("step");
    assert.doesNotMatch(await content(), /First leak/);
    assert.match(await content(), /Output .int. · 3/);
    await go("Model");
    await click("setfeatureheat");
    await click("logAudit");
    assert.match(await content(), /Centre · 7/);
    await click("setscopetrain");
    await click("logAudit");
    assert.match(await content(), /Centre · 6/);
    await layouts("isolation");
    await note(
      "explanation",
      "The threshold moved but no example crossed it. Validate later on new robots.",
    );
    await click("leakFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="leakFinish"]');
    assert.match(await content(), /Completed/);
    await go("Progress");
    assert.match(await content(), /007 · The Apparent Genius/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    assert.match(
      await p.inputValue('[data-note="edit"]'),
      /feature = "ticket"/,
    );
    await go("Cases");
    await click("pipeline");
    const incident = require("../public/pipeline.json").controls[0].output[0];
    assert.ok(
      (await content()).includes(
        "soaring to " + incident.toLocaleString("en-US") + " kg",
      ),
    );
    await layouts("lunar");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    for (const [index, pattern] of [
      /Accepted/,
      /Shape error/,
      /Missing or invalid/,
      /Schema error/,
      /Unit error/,
      /Zero range/,
    ].entries()) {
      await click("probe" + index);
      assert.match(await content(), pattern);
    }
    await note("metres", "300");
    await note("speedShare", "0.25");
    await note("heightShare", "0.5");
    await click("calibrate");
    assert.match(await content(), /All three values agree/);
    await note("prediction", incident + ". Numeric shape alone is valid.");
    await go("Debugger");
    for (let i = 0; i < 6; i++) await click("step");
    assert.match(await content(), /First divergence at line 3/);
    assert.ok((await content()).includes("Output (text) · " + incident));
    await note(
      "diagnosis",
      "Convert cm, put speed first and reuse training ranges.",
    );
    await go("Repair");
    await click("pipeTests");
    assert.match(await content(), /Review failed checks/);
    const adapter =
      "height = height_cm / 100\nrow = np.array([[speed, height]])\nscaled = (row - low) / span";
    await note("edit", adapter.replace("(row - low) / span", "row"));
    await click("pipeTests");
    assert.match(await content(), /Review failed checks/);
    await note("edit", adapter);
    await click("pipeTests");
    assert.match(await content(), /Pipeline checks passed/);
    await click("inspect");
    for (let i = 0; i < 6; i++) await click("step");
    assert.match(await content(), /Output .text. · 7.0/);
    assert.doesNotMatch(await content(), /First divergence/);
    await go("Model");
    await click("logPipe");
    for (const i of [0, 1, 2]) {
      await click("toggle" + i);
      await click("logPipe");
    }
    await layouts("outlier");
    await audit();
    await note("mae", "2.5");
    await note("mse", "7");
    await click("checkErrors");
    assert.match(await content(), /Square each error/);
    await note("mse", "13");
    await click("checkErrors");
    assert.match(await content(), /Math ✓/);
    await note(
      "explanation",
      "Squaring magnifies the large miss. Verify the input contract on fresh landings.",
    );
    await click("pipeFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="pipeFinish"]');
    assert.match(await content(), /Completed/);
    await go("Progress");
    assert.match(await content(), /008 · The Broken Pipeline/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    assert.match(await p.inputValue('[data-note="edit"]'), /scaled = row/);
    await go("Cases");
    await click("clue");
    await layouts("kart");
    await audit();
    await p.click("main .primary");
    assert.match(await content(), /Learn one question/);
    await p.click("main .primary");
    await note("prediction", "The light changes with the drills.");
    await go("Debugger");
    for (let i = 0; i < 5; i++) await click("step");
    assert.match(await content(), /0\/10 match/);
    await note("diagnosis", "The tree follows the beacon even after reversal.");
    await go("Model");
    await click("repeat1");
    await click("logClue");
    await click("column1");
    await click("logClue");
    await click("column0");
    await layouts("shuffle");
    await audit();
    await note("mean", "40");
    await note("width", "20");
    await click("clueMath");
    assert.match(await content(), /Add all five/);
    await note("mean", "48");
    await click("clueMath");
    assert.match(await content(), /Mean and range agree/);
    await go("Repair");
    await note("edit", "cols = [0]");
    await click("clueTests");
    assert.match(await content(), /Review feature selection/);
    await click("clueFinish");
    assert.match(await content(), /Verify the current/);
    await note("edit", "cols = [1]");
    await click("clueTests");
    assert.match(await content(), /Both checks passed/);
    await click("inspect");
    for (let i = 0; i < 5; i++) await click("step");
    assert.match(await content(), /8\/10 match/);
    await go("Repair");
    await note(
      "explanation",
      "The schedule drives both signals. Randomise the light at fixed moisture in simulation.",
    );
    await click("clueFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="clueFinish"]');
    assert.match(await content(), /Completed/);
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await go("Cases");
    await click("flare");
    await layouts("sun");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await note("probe", "75");
    await click("probeFlare");
    assert.match(await content(), /Probability must/);
    await note("low", "70");
    await note("high", "80");
    await note("pair", "0.485");
    await click("flareMath");
    assert.match(await content(), /frequencies and the two-window score agree/);
    await note("prediction", "0.9 prints, opposite errors cancel.");
    await go("Debugger");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /First divergence/);
    await note("diagnosis", "Signed penalties cancel.");
    await go("Model");
    await click("releaseFlare");
    assert.doesNotMatch(await content(), /Final Brier/);
    await go("Repair");
    await click("flareTests");
    assert.match(await content(), /Review the scoring line/);
    await note("edit", "loss = error ** 2");
    await click("flareTests");
    assert.match(await content(), /Scoring checks passed/);
    await click("inspect");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /Output · 0.81/);
    await go("Model");
    await layouts("reliability");
    await audit();
    await click("logFlare");
    await click("adjustFlare");
    await click("logFlare");
    assert.match(await content(), /Calibrated · 0.185/);
    await note("forecast", "Small samples may not generalise.");
    await click("releaseFlare");
    assert.match(await content(), /Final Brier · 0.165 raw → 0.175 calibrated/);
    await p.getByText("Verify final counts").click();
    assert.match(await content(), /raw +adjusted/);
    await note(
      "explanation",
      "The later frequencies changed. Gather more independent windows.",
    );
    await click("flareFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="flareFinish"]');
    assert.match(await content(), /Completed/);
    await go("Repair");
    assert.match(await content(), /Locked after/);
    for (let i = 0; i < 4; i++) await click("hint");
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await go("Model");
    assert.doesNotMatch(await content(), /Final Brier/);
    await go("Cases");
    await click("drift");
    await layouts("coast");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await note("before", "25");
    await note("after", "75");
    await note("partial", "35");
    await click("driftMath");
    assert.match(await content(), /inspected readings only/);
    await note("partial", "70");
    await click("driftMath");
    assert.match(await content(), /provisional score agree/);
    await note(
      "prediction",
      "Seven out of twenty is 35%, which penalises late labels.",
    );
    await go("Debugger");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /First divergence/);
    await note(
      "diagnosis",
      "Missing reports count as misses. With none, do not score.",
    );
    await go("Repair");
    await click("driftTests");
    assert.match(await content(), /Review the denominator/);
    await note("edit", "accuracy = correct / known if total else None");
    await click("driftTests");
    assert.match(await content(), /ZeroDivisionError/);
    await note("edit", "accuracy = correct / known if known else None");
    await click("driftTests");
    assert.match(await content(), /Monitoring checks passed/);
    await click("inspect");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /Output · 0.7 /);
    await go("Model");
    await click("logDrift");
    for (const a of ["changeMix", "changeLink", "changeMix"]) {
      await click(a);
      await click("logDrift");
    }
    assert.match(await content(), /Week 3 · Wait for labels/);
    await layouts("weekly");
    await audit();
    await note(
      "explanation",
      "The mix and the risk among rough crossings can each lower accuracy.",
    );
    await click("arrival");
    assert.match(await content(), /Week 3 · 20\/20 inspected · 55%/);
    await click("trigger5");
    assert.match(await content(), /Rule response · Investigate/);
    await click("trigger45");
    assert.match(await content(), /Week 3 · Watch/);
    await click("trigger15");
    assert.match(await content(), /Week 3 · Investigate/);
    await note(
      "follow",
      "Fifteen points ignores a single random miss. Check label rules and another complete week.",
    );
    await click("driftFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="driftFinish"]');
    assert.match(await content(), /Completed/);
    await go("Progress");
    assert.match(await content(), /Scenarios logged · 4\/4/);
    assert.match(await content(), /Trigger · 15 points/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await go("Cases");
    await click("brain");
    await layouts("arm");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await note("loss", "4");
    await note("gradient", "4");
    await note("updated", "2");
    await click("brainMath");
    assert.match(await content(), /Double the signed error/);
    await note("gradient", "-4");
    await click("brainMath");
    assert.match(await content(), /calculations agree/);
    await note("prediction", "The output is zero so loss rises.");
    await go("Debugger");
    for (let i = 0; i < 7; i++) await click("step");
    assert.match(await content(), /First divergence/);
    await note("diagnosis", "Adding the gradient moves uphill.");
    await go("Repair");
    await click("brainTests");
    assert.match(await content(), /Review the update/);
    await note("edit", "updated = weight - rate * gradient");
    await click("brainTests");
    assert.match(await content(), /Update checks passed/);
    await click("inspect");
    for (let i = 0; i < 7; i++) await click("step");
    assert.match(await content(), /Output · 2.0 · new loss 1/);
    await go("Model");
    await click("later");
    await click("earlier");
    for (const i of [0, 1, 2, 3]) {
      await click("rate" + i);
      if (i !== 3) await click("lastFrame");
      await click("logBrain");
      if (i === 1) {
        await p.getByText("Inspect activation history").click();
        assert.match(await content(), /Positive outputs out of five/);
        await p.getByText("Inspect activation history").click();
        await layouts("training");
        await audit();
      }
    }
    assert.match(await content(), /Nonfinite proposed update/);
    await note("unit", "1");
    await click("brainFinish");
    assert.match(await content(), /Find the unit/);
    await note("unit", "3");
    await note(
      "explanation",
      "Try 0.1 again. Change only the third bias to see whether its activation becomes positive.",
    );
    await click("brainFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="brainFinish"]');
    assert.match(await content(), /Completed/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await go("Cases");
    await click("attribution");
    await layouts("polar");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await note("baseline", "20");
    await note("km", "2");
    await note("packs", "4");
    await click("attrMath");
    assert.match(await content(), /Subtract the average distance/);
    await note("km", "-2");
    await click("attrMath");
    assert.match(await content(), /values match SHAP/);
    await note("prediction", "The panel adds unsigned sizes and prints 26.");
    await go("Debugger");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /First divergence/);
    await note("diagnosis", "Absolute values discard direction.");
    await go("Repair");
    await click("attrTests");
    assert.match(await content(), /Review the reconstruction/);
    await note("edit", "total = base + distance + abs(cargo)");
    await click("attrTests");
    assert.match(await content(), /Review the reconstruction/);
    await note("edit", "total = base + distance + cargo");
    await click("attrTests");
    assert.match(await content(), /Explanation checks passed/);
    await click("inspect");
    for (let i = 0; i < 4; i++) await click("step");
    assert.match(await content(), /Output · 22.0/);
    await go("Model");
    await p.getByText("Check both SHAP orders by hand").click();
    assert.match(await content(), /Distance changes the first row by 18 − 20/);
    await layouts("impact");
    await audit();
    await click("logAttr");
    await click("bg1");
    await click("logAttr");
    assert.match(await content(), /Prediction · 22 Wh/);
    assert.match(await content(), /26 \(base\) -4/);
    await click("bg0");
    await click("load1");
    await click("logAttr");
    assert.match(await content(), /Prediction · 18 Wh/);
    await note("fleet", "1");
    await click("meanAttr");
    assert.match(await content(), /Drop the signs/);
    await note("fleet", "4");
    await click("meanAttr");
    assert.match(await content(), /Distance averages 4/);
    await note(
      "explanation",
      "Cargo dominates A but distance dominates the group. Compare measured flights before claiming causation.",
    );
    await click("attrFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="attrFinish"]');
    assert.match(await content(), /Completed/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await go("Cases");
    await click("regression");
    await layouts("dish");
    await audit();
    await p.click("main .primary");
    await p.click("main .primary");
    await note("old", "90");
    await note("new", "80");
    await note("drop", "10");
    await click("regMath");
    assert.match(await content(), /accuracies and the drop agree/);
    await note(
      "prediction",
      "The boundary test fails despite meeting the tolerance.",
    );
    await go("Debugger");
    for (let i = 0; i < 5; i++) await click("step");
    assert.match(await content(), /FAIL · AssertionError/);
    await note("diagnosis", "Strict comparison misses equality at 70.");
    await go("Model");
    await click("rollback");
    await click("smoke");
    await click("promote");
    assert.match(await content(), /Blocked/);
    await go("Repair");
    await click("regTests");
    assert.match(await content(), /missed the defect/);
    const spec = await p.inputValue('[data-note="spec"]');
    await note("spec", spec.replace("71", "70"));
    await click("regTests");
    assert.match(await content(), /Candidate 1.1 · FAIL/);
    await note("edit", "return score >= 69");
    await click("regTests");
    assert.match(await content(), /101 integer scores · FAIL/);
    await note("edit", "return score >= 70");
    await click("regTests");
    assert.match(await content(), /Regression checks passed/);
    await layouts("regression");
    await audit();
    await click("inspect");
    for (let i = 0; i < 5; i++) await click("step");
    assert.match(await content(), /PASS · no printed output/);
    await go("Model");
    await click("promote");
    assert.match(await content(), /Active · 1.1.1/);
    await note(
      "explanation",
      "Roll back 1.1 because 70 failed. All ten matched 1.0 after restore. Patch 1.1.1 still misses signal 8.",
    );
    await click("regFinish");
    assert.match(await content(), /Case saved/);
    await p.reload();
    await p.waitForSelector('[data-action="regFinish"]');
    assert.match(await content(), /Completed/);
    await go("Repair");
    await note("spec", spec);
    await go("Model");
    await click("promote");
    assert.match(await content(), /Blocked/);
    await go("Repair");
    for (let i = 0; i < 4; i++) await click("hint");
    assert.match(await content(), /Verified reference/);
    await p.click("#settings");
    await click("reset");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    await p.selectOption("#mode", "2");
    await go("Repair");
    assert.doesNotMatch(await content(), /Verified reference/);
    assert.doesNotMatch(
      await p.inputValue('[data-note="spec"]'),
      /return 70|assert keep/,
    );
    await note("spec", spec.replace("71", "70"));
    await note("edit", "return score >= 70");
    await click("regTests");
    assert.match(await content(), /Regression checks passed/);
    for (const id of ["snow", "game"]) {
      const snow = id === "snow";
      await go(snow ? "Challenges" : "Cases");
      await click(id);
      assert.equal(await p.inputValue("#mode"), "2");
      await layouts(id);
      await audit();
      await p.click("main .primary");
      await click("probe0");
      assert.match(await content(), /two different hypotheses/);
      await note(
        "theory",
        snow
          ? "The sensor is inaccurate."
          : "Missing scores affect the average.",
      );
      await note(
        "alternative",
        snow ? "The conversion is wrong." : "Opposite errors cancel.",
      );
      await note(
        "forecast",
        snow ? "Ruler and sensor disagree." : "One match is pending.",
      );
      await click("probe0");
      await note(
        "forecast",
        snow
          ? "A threshold warning is missing."
          : "Only three labels are available.",
      );
      await click("probe1");
      await note("answer", snow ? "45" : "4");
      await click("invMath");
      assert.match(await content(), /Calculation agrees/);
      await note(
        "observed",
        snow
          ? "Ruler agrees but warnings are missing."
          : "Only three finished.",
      );
      await go("Debugger");
      for (let i = 0; i < (snow ? 11 : 13); i++) await click("step");
      await note(
        "diagnosis",
        snow
          ? "Scale and equality are wrong."
          : "Signed errors and total count are wrong.",
      );
      await go("Repair");
      await click("invTests");
      assert.match(await content(), /Review failing/);
      const fix = snow
        ? "height = mm / 10\nwarn = height >= 30"
        : "penalty = abs(error)\nmetric = total / known if known else None";
      await note("edit", fix);
      await note("trial", snow ? "Pad C should warn." : "Sum increases.");
      await click("one0");
      await note(
        "trial",
        snow ? "No changes at the wrong scale." : "Fewer matches in divisor.",
      );
      await click("one1");
      await click("invTests");
      assert.match(await content(), /Regression checks passed/);
      await layouts(id + "lab");
      await audit();
      await go("Model");
      await note("custom", snow ? "305" : "-6");
      await note("expected", snow ? "False" : "3");
      await click("ownTest");
      assert.match(await content(), /do not all agree/);
      await note("expected", snow ? "True" : "4");
      await click("ownTest");
      await note(
        "explanation",
        "The two changes isolate separate faults. New data still needs review.",
      );
      await click("invFinish");
      assert.match(await content(), /Investigation saved/);
      await p.reload();
      await p.waitForSelector('[data-action="invFinish"]');
      assert.match(await content(), /Completed/);
      await go("Progress");
      assert.match(await content(), /Transfer awaiting human review/);
      await go("Repair");
      for (let i = 0; i < 4; i++) await click("hint");
      assert.match(await content(), /Verified reference/);
      await p.click("#settings");
      await click("reset");
      await go("Repair");
      assert.doesNotMatch(await content(), /Verified reference/);
      assert.notEqual(await p.inputValue('[data-note="edit"]'), fix);
      await go("Progress");
      await p
        .getByText(snow ? "Archived · Case 015" : "Archived · Case 016", {
          exact: true,
        })
        .first()
        .click();
      assert.match(await content(), /Previous work hidden/);
      assert.ok(!(await p.locator("main").textContent()).includes(fix));
    }
    await go("Challenges");
    await click("signal");
    await layouts("signal");
    await audit();
    await go("Model");
    await click("seal");
    assert.match(await content(), /sealed/);
    await go("Evidence");
    await note("theory", "Incorrect instrument");
    await note("other", "Boolean error");
    await note("prediction", "Look for 70");
    await click("instrument0");
    await note("prediction", "Drill at B");
    await click("instrument1");
    await note("observed", "Crew confirms B was a drill");
    await note("count", "2");
    await click("qaMath");
    await go("Debugger");
    for (let i = 0; i < 12; i++) await click("step");
    await note("analysis", "B is counted despite False");
    await note("diagnosis", "Strict threshold and wrong hit gate");
    await go("Repair");
    await click("validate");
    assert.match(await content(), /Mismatch/);
    await note("edit", "alert = score >= 70\nhit = alert and actual");
    for (const i of [0, 1]) {
      await note("predict", i ? "Only D counts" : "A will sound");
      await click("solo" + i);
    }
    await click("validate");
    await note("reason", "Count only confirmed alerts");
    await audit();
    await go("Model");
    await click("seal");
    assert.match(await content(), /Final checks passed/);
    await go("Repair");
    assert.equal(await p.locator('[data-note="edit"]').count(), 0);
    await go("Model");
    await note("limits", "Tiny manifest");
    await note("recommend", "Keep human backup");
    await click("qaFinish");
    await p.reload();
    await p.waitForSelector('[data-action="flightExport"]');
    assert.match(await content(), /Completed/);
    await layouts("audit");
    await audit();
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("flightExport"),
    ]);
    await p.click("#settings");
    await p.setInputFiles("#flightRead", await download.path());
    await p.waitForFunction(() =>
      document
        .querySelector("#auditRead")
        .textContent.includes("Keep human backup"),
    );
    await p.setInputFiles("#flightRead", {
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
    await p.waitForFunction(() =>
      document
        .querySelector("#auditRead")
        .textContent.includes("Invalid flight"),
    );
    await click("reset");
    await p.click("#settings");
    assert.equal(await p.locator("#flightRead").count(), 0);
    await go("Model");
    assert.match(await content(), /sealed/);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "passed");
  } finally {
    await b.close();
  }
}
(async () => {
  await run(chromium, process.env.CHROMIUM);
  await run(webkit, process.env.WEBKIT);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

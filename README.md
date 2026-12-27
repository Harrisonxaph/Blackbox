# Project Black Box — AI Engineering Detective Laboratory

AI Engineering Academy · Build 07 · Catalogue 03

Audit a satellite developer’s claim of perfect crater detection. Start with **Start investigation**, work through seven short Python examples, check five observations, replay a real scoring script and repair its loop. Use **Independent Challenges** to investigate football decisions with a different logic error. Allow 10–20 minutes per investigation.

![Investigation desk](docs/1440.png)

[Phone layout](docs/390.png) · [Teaching design](EDUCATIONAL_SPEC.md) · [Roadmap](ROADMAP.md) · [Test instructions](TESTING.md)

## Local use

Run `python -m http.server 8100 -b 127.0.0.1 -d public` and open http://127.0.0.1:8100/ in a modern browser. No build, account or runtime dependencies. For a static HTTPS host including Vercel, use the public directory as output with no framework or build command. No deployment is required here.

Load online once and let the service worker finish caching. Reopen the same URL offline. Browser storage eviction or private browsing can remove both cache and progress. Settings exports or restores a local JSON backup. Import replaces stored attempts after confirmation. Keep backups private.

## Scope

M0 through M15. All data are synthetic. CPython 3.12 generated the bundled replays. A limited JavaScript interpreter evaluates edits locally. It accepts a single counter update optionally guarded by one comparison in M1, one score comparison in M2, a two-key dictionary update in M3, a denominator assignment in M4, a score-list assignment in M5, three pipeline assignments in M6 and M7, one column-list assignment in M8, a loss assignment in M9, a conditional accuracy assignment in M10, one signed weight update in M11, a sum of attribution terms in M12, a pytest fixture, assertion and decision rule in M13, two case-specific assignments in M14 or an alert and hit assignment in M15. No general Python runtime, usage tracking or network submission of learner inputs. See [architecture](ARCHITECTURE.md) for boundaries and [progress](PROGRESS.md) for outstanding work.

## M2 · False Alarm

Open **Case Library → Start False Alarm**. The first two case numbers already belong to The Miscount and its football transfer exercise, so False Alarm is Case 003. Starting archives the current attempt.

Trace Kestrel's decision at exactly 60 points, count two types of mistake and write a Boolean expression that passes unfamiliar boundary checks. Use Model Inspector to compare three thresholds with fixed validation scores. Explain why equal error rates can have different consequences.

[Desktop](docs/rover1440.png) · [Phone](docs/rover390.png) · [Cost comparison](docs/costs390.png)

## M3 · Evidence Matrix

Open **Case Library → Start Evidence Matrix**. Case 004 asks why a deep space receiver reports the wrong number of misses while accounting for every transmission. Learn dictionary keys, rebuild the counts and follow one update at a time. Use **Trace a total back to its recordings** in Evidence Laboratory to investigate a disputed count. Repair the update, test it on unfamiliar data and flip one guess in Model Inspector.

[Desktop desk](docs/matrix1440.png) · [Phone desk](docs/matrix390.png) · [Repair checks](docs/checks390.png)

## M4 · The Forgotten Minority

Open **Case Library → Start The Forgotten Minority**. Case 005 asks why a rescue detector can score 90% accuracy and miss both climbers. Adjust the balance of occupied and clear sectors, trace a call to a faulty recall function and repair one line. Compare three sets of predictions and recommend a detector for a crew that can investigate five alerts.

[Desktop desk](docs/rescue1440.png) · [Phone desk](docs/rescue390.png) · [Dispatch comparison](docs/dispatch390.png)

## M5 · The Memoriser

Open **Case Library → Start The Memoriser**. Case 006 investigates a football predictor claiming 100% accuracy. Compare three classifiers on the same shots. Track how learning curves change with training size, trace a faulty Python model selector, repair it and explain your choice before locking.

The final test is a single 40-shot evaluation per assessed attempt. Reloading preserves the result. Replaying archives the attempt and starts a fresh test stream. Report all attempts, including disappointing scores. Free experimentation uses training and validation only.

[Desktop desk](docs/stadium1440.png) · [Phone desk](docs/stadium390.png) · [Learning curves](docs/curves390.png)

## M6 · The Apparent Genius

Open **Case Library → Start The Apparent Genius**. Case 007 audits a perfect warehouse battery fault report. Inspect synthetic shift records, filter by date and robot ID, follow a Pandas-style calculation and repair three assignments. Compare two pipelines with equal validation scores but different learned averages.

Pandas runs during evidence generation and testing. The browser uses its own restricted interpreter and local arithmetic. No Python installation is needed for learners. Contaminated examples are explicitly labelled and isolated from other cases.

[Desktop desk](docs/warehouse1440.png) · [Phone desk](docs/warehouse390.png) · [Controlled experiment](docs/isolation390.png)

## M7 · The Broken Pipeline

Open **Case Library → Start The Broken Pipeline**. Case 008 follows a lunar lander’s fuel estimate from a sensor packet through a fitted linear regression. Inspect NumPy shapes, try malformed inputs and repair the units, column order and scaling. Compare four validation descents and explore how one unusually large miss changes two error metrics.

NumPy runs during development to fit the model and produce independent controls. All learner calculations run locally without a Python download.

[Desktop desk](docs/lunar1440.png) · [Phone desk](docs/lunar390.png) · [Error comparison](docs/outlier390.png)

## M8 · The Wrong Clue

Open **Case Library → Start The Wrong Clue**. Investigate why a kart skid detector fails when track lights reverse. Follow the fitted question, shuffle each feature, then edit a Python list to remove one input and compare refits. All experiments work from bundled synthetic data offline.

## M9 · The Confident Liar

Open **Case Library → Start The Confident Liar**. Compare solar flare warnings with event frequencies. Trace a score that hides opposite errors, repair the penalty and read a reliability diagram. Log both validation scores before predicting how the same adjustment will fare on later windows.

## M10 · The Changing World

Open **Case Library → Start The Changing World**. Investigate a coastal warning system. Repair a monitor that counts missing inspections as failures, isolate two kinds of drift and watch the score change when delayed inspections arrive. Set an alert threshold and justify a follow-up check.

## M11 · The Unstable Brain

Open **Case Library → Start The Unstable Brain**. Work through one robot arm update, repair its direction and verify against PyTorch. Compare recordings from a small neural network with four learning rates. Inspect losses, gradients, inactive units and a rejected update. The offline app needs no PyTorch installation.

## M12 · Inside the Black Box

Open **Case Library → Start Inside the Black Box**. A polar research drone predicts 22 Wh but the explanation panel totals 26 Wh. Rebuild the signed contributions, inspect both feature orders and compare local and global importance. Change the reference flights and try carrying one fewer sample pack. Recorded SHAP checks work offline without installing Python.

## M13 · The Regression

Open **Case Library → Start The Regression**. Compare two radio telescope releases on the same signals. Write a pytest fixture and assertion that catch a boundary failure, repair the decision and rehearse rollback, verification and promotion. Independent mode leaves both test bodies for the learner. All release actions are local simulations.

## M14 · Independent Investigator

Open **Independent Challenges** or **Case Library**. Whiteout investigates an unsafe glacier landing decision. Overtime audits a game dashboard’s prediction errors. Each starts in independent mode. Write competing hypotheses, predict evidence before opening tools, trace the original Python and run one change at a time. Verify both repairs together and construct a fresh example with your own expected result. The progress record separates first attempts, replays and supported work.

## M15 · Final Qualification

Choose **Independent Challenges → Start Last Signal**. Audit a distress beacon in two short sessions. Inspect two instruments, calculate the expected count and trace the original. Test one change at a time in Repair Workshop. Review your candidate in Model Inspector before locking. A second flight evaluates the frozen candidate once per attempt.

Record limitations and a release decision. **Export audit JSON** saves a single report including the attempt, even after a failed evaluation. **Settings → Read a flight audit** opens it locally without replacing progress. During an open independent qualification this viewer is hidden. Restarting archives the current work and marks another evaluated flight as a repeat. Only share a file after reviewing its notes.

[Phone](docs/signal390.png) · [Desktop](docs/signal1440.png) · [Final evaluation with spoilers](docs/audit1440.png)

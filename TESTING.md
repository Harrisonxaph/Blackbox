# Verification

Use Python 3.12 and Node 24. Run `python record.py` and check for unexpected changes to public/data.json. Run `npm test` with no installed packages. The three unittest checks cover original and repaired recordings, branch indexes, invalid inputs and control values. Three node:test checks verify complete snapshot parity for both cases and rejection of invalid data, unsupported edits and misleading counters.

For browser verification run `npm ci`, `npx playwright install --with-deps chromium webkit`, then `npm start`. In another terminal run `npm run browser`. CHROMIUM and WEBKIT can select compatible installed executables. The script refreshes the two Chromium desk screenshots in docs. Use isolated browser profiles. No hosted CI is required.

The browser walkthrough checks horizontal overflow at 375, 390, 430, 768, 820, 1024 and 1440 pixels on the desk and workshop, plus an 844 by 390 desk. It checks reduced motion, keyboard activation, seven lessons, manual evidence, a controlled change, replay controls, breakpoints, first divergence, hints, reveal, bad and good edits, completion, reload, reset, backup round trip, transfer and offline reload. Chromium runs axe on the desk, debugger and workshop.

Before release, test real Safari storage eviction, VoiceOver reading order and live updates, external keyboard navigation and rotation during replay. Review instruction clarity with a beginner. Check that the learner can explain why fixing the evaluator leaves the guesses untouched. Automated checks cannot determine this.

## M2 additions

Regenerate with `python alarm.py` and inspect public/rover.json. The combined suite now has six unittest and six Node checks. It compares all four configurations to CPython, verifies the tie, rejects invalid data and misleading edits, and checks both operand orders across all integer score and threshold pairs in 0–100.

The browser walkthrough continues offline after M1. Check M2 counts, trace, repair, higher-cost rejection, completion, reload, reveal reset and free experiment mode. The same viewport checks cover the rover desk and cost view. Two additional Chromium axe scans cover those pages. Screenshots include scripted example notes.

## M3 additions

Run `python matrix.py` to regenerate the committed controls. The combined suite contains nine Python and ten JavaScript tests. Compare both key orders to CPython at every update. Check totals, contributor indexes, absent classes, invalid inputs, overwrite errors, parser limits and backup state.

The browser walkthrough remains offline from M1 onward. M3 checks cell and margin filters, manual totals, stepping backwards over divergence, failed edits, a successful edit, a controlled trial, completion after reload and reveal reset. The matrix desk and repair result are measured at the seven specified widths and landscape. Chromium also runs axe on the matrix desk and debugger. Screenshots are scripted examples.

## M4 additions

Run `python minority.py` to regenerate the case. The combined suite has thirteen Python and fifteen JavaScript tests. M4 covers the function and guard, all-clear predictions, class mix, CPython parity, incorrect edits, invalid lists and backup validation.

With scikit-learn 1.3 or later available, run `python -c "from minority import cross_check; cross_check()"` without disabling assertions. This separate check covers all 64 pairs of three binary labels and the three full detector lists. It is optional for routine tests.

Playwright continues offline into M4, changes the class mix, checks written percentages, inspects a None return, rejects faulty updates and a mismatched recommendation, verifies a repaired return and tests completion, reload and reset. Layout checks cover desk and dispatch at the existing viewport sizes. Both screens also have Chromium axe scans.

## M5 additions

Run `python memoriser.py` to regenerate the development fixture. The combined suite includes 17 Python and 20 JavaScript tests. Verify row separation, deterministic fitting, training-only inputs, stable ties, all 12 browser fits against Python, the ranking loop, invalid selection sources, practice isolation, locking and result persistence. No particular final score is required.

The offline Playwright sequence compares models, logs sample sizes, traces both selectors, rejects the original and a test-data assignment, locks the verified choice and scores it once. It checks reload, backup and restore, locked editing, restart and free experiment mode. Both engines exercise desk and curve widths. Chromium runs axe on both views.

With scikit-learn available, run `python -c "from memoriser import cross_check; cross_check()"` without disabling assertions to compare 24 development counts with independent library implementations. This optional check never generates the final set.

## M6 additions

For the full development suite install Pandas in a local Python environment (tested with 2.2.3). Run `python genius.py` to recreate the recorded fixture and `npm test` for 21 Python and 24 JavaScript tests. The four Pandas tests explicitly skip when Pandas is unavailable. The static app needs no Python package.

Check exact duplication, different shifts for the same robot, time boundaries, empty and invalid inputs, all 18 configurations and the validation perturbation. Only the isolated configuration should pass, including when a contaminated configuration has the same score. Playwright exercises the duplicate mask, time and group filters, manual arithmetic, original and repaired traces, a partial repair, both mean scopes, completion, reload and reset offline. Desk and comparison layouts cover the existing widths. Chromium also scans the desk and evidence table with axe.

## M7 additions

Install NumPy in the development environment (tested with 2.3.5) and run `python pipeline.py` to recreate the recorded controls. With NumPy and Pandas installed, `npm test` runs 25 Python and 28 JavaScript tests. The four NumPy reference tests explicitly skip without NumPy. Check all eight transformation combinations against the fixture, matching units and fresh inputs, shape and schema violations, missing readings, zero variance and the outlier control.

The browser walkthrough exercises all six input probes, calculation feedback, the original and corrected trace outputs, partial repair rejection, four controlled configurations, metric feedback, reload and reset. The incident value is checked against the NumPy fixture. Viewport tests cover the lunar desk and outlier view. Both receive Chromium axe scans.

## M8 additions

Run python clue.py with scikit-learn 1.8.0 and NumPy 2.3.5. Compare the committed fixture and run npm test. Four new Python tests skip without scikit-learn. Check preservation of the untouched column and the shuffled multiset, repeated score drops, input guards, all three fits and both validation panels. Node tests check replay, selection syntax, attempt integrity and arithmetic. The offline browser sequence exercises both feature logs, incorrect and corrected answers, repair rejection, edited trace, completion, reload and reveal reset. Check kart and shuffle layouts at all existing widths and scan both with axe.

## M9 additions

Run python flare.py and compare public/flare.json. Run npm test. Compare individual signed and squared contributions exactly and aggregated floating-point means within 1e-12 across Python and JavaScript. Check bin endpoints, empty groups, malformed pairs, invalid labels, missing-rate fallback and fitting independence. Verify that final results require both validation logs and a prediction. Browser checks cover probability rejection, hand arithmetic, both traces, failed and successful edits, final lock, offline reload and reset. Scan the solar desk and reliability page at the existing widths and with Chromium axe.

## M10 additions

Run python drift.py and compare public/drift.json. Run npm test. Compare all six panels with Python, verify fixed conditional proportions under input changes, preserve readings through label arrival and distinguish missing accuracy from zero. Exercise both guards with both divisors and the inclusive alert boundary. Browser checks cover arithmetic feedback, traces, partial repair failure, all four scenario logs, arrival, threshold trade-offs, saved progress and reveal reset. Apply the existing layouts and axe checks to the coastal desk and weekly comparison.

## M11 additions

Install CPU PyTorch in the development Python environment (tested with 2.16.0+cpu). Run python brain.py to recreate the recorded controls. Run npm test. Four Python tests skip when torch is absent. Check symmetric finite differences, SGD parity, identical initial frames, separate validation inputs, persistent and late silence, invalid rates and a rejected nonfinite update. Compare recorded float32 values within tolerance. The offline walkthrough checks hand feedback, both traces, failed and verified edits, rate replay, activation history, safety stop, completion, reload and reset. Apply the existing layouts and axe checks to the arm desk and training inspector.

## M12 additions

With SHAP 0.54.1 installed, run python attribution.py to regenerate the recording. Run npm test. Four Python tests skip without SHAP. Compare both reference groups with the direct formula and all feasible flights with the additive identity. Reject invalid loads, malformed edits and a repair that works only for positive cargo. Check both replacement orders, background sensitivity, fixed global rows, counterfactual energy, completion, offline reload and reset. Apply the existing layouts and axe checks to the polar desk and attribution view.

## M13 additions

Install pytest (tested with 9.2.0) and run python regression.py to recreate the recorded controls. Run npm test. Four new Python tests skip without pytest. Verify all three actual pytest outcomes, integer edges, validation, the tolerance tie and all 505 supported operator/threshold pairs. Exercise weak tests, the failing candidate, a neighbouring-score failure, successful patch, blocked promotion, restored decisions, reload, post-promotion edits and independent reset offline. Apply existing layout and axe checks to the dish desk and repair workshop.

## M14 additions

Run python investigator.py to regenerate controls and npm test for Python and Node checks. Compare each stage and result for all four combinations in both incidents. Exercise masking, missing results, invalid input, stale edits, separate interventions, learner checks and imported history. Browser walkthroughs enter through both navigation routes, require predictions, reject faulty work and an incorrect custom expectation, then complete and reload offline. Reset after revealing the reference and expand the matching archive to check that no repair leaks. Apply existing responsive and axe checks to both desks and workshops.

## M15 release checks

Regenerate with `python qualification.py`. Run the full unit suite and offline walkthrough above. Verify CPython parity on both flights, malformed edits, disjoint rows, the original trace, missed boundary, false alert, unchecked interventions, practice lockout, stale changes, a candidate that fails only on the final flight, hint and repeat status, competency evidence and inconsistent report rejection.

The browser test opens Last Signal from Independent Challenges and tries an early lock. It investigates, repairs, locks, checks the edit is read-only, writes the audit and reloads. It downloads the report and opens valid and invalid files in Settings before resetting. Inspect both screenshot sizes for the desk and final results. Confirm offline use, readable text, final outcome labels and no answer disclosure after reset.

### Physical release gate

On iPhone Safari and iPad Safari in both orientations, load once, close, disconnect, relaunch and resume a partial audit. Check zoom, touch targets, external keyboard focus, VoiceOver step announcements and orientation changes during replay. Lock once, download into Files and reopen from Settings. Check offline retention after a browser restart and recovery from an exported progress backup after storage loss. On Windows check keyboard navigation and JSON download and reopen. Record OS, browser, assistive technology and observed defects. Repeat with a beginner explaining the difference between a correct evaluator and a useful alert policy. Keep release sign-off open until reviewed.

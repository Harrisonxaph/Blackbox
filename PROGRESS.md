# Build 07 review

M0 through M15 implemented. Physical release review remains open. Six earlier project READMEs reviewed read-only. The main addition is the separation of model output, counting logic and independent verification.

- Beginner and educational review found a need for a distinct transfer defect. The football case now compares a prediction with itself. Foundation examples remain available. No learner study conducted.
- Engineering, mathematical and scientific review confirmed first divergence at index 2, unchanged inputs, 3 of 5 correct, 2 misses and 60%. Only deterministic synthetic examples are used. Invalid samples stop before scoring.
- Investigation review caught a blur handler that discarded the first click after editing. Corrected and retested the full flow. Changing the body invalidates completion. Replays archive earlier submissions.
- Visual, mobile and accessibility review included rendered Chromium desktop and phone screenshots. Added a mobile progress label. Both Playwright engines passed the checks in TESTING.md. Three Chromium axe scans reported zero violations. This was browser emulation without physical devices or screen reader verification.
- Maintainability review used a shared interpreter and real CPython parity tests. Three Python and three JavaScript tests passed. Browser checks ran with system Chromium and Playwright WebKit with temporary Linux dependencies.

Remaining risks include limited edit syntax, human grading of written reasoning, local storage loss, finite controls, and assistive technology or mobile browser differences. The installed service worker requires an updated cache key for future changes. The M2 follow-up is recorded below.

## M2 review

False Alarm is Case 003. Beginner review added the original code before prediction and a field guide distinguishing points from probabilities. The implementation and mathematics review checked the exact tie, two error types, 30% to 20% change and the equal-error cost comparison. The investigation separates an implementation error from a decision policy and keeps synthetic scores unchanged.

Six Python and six JavaScript tests passed. Chromium and WebKit completed the extended walkthrough, including M2 offline, failed repair rejection, save and reset. Five Chromium axe scans reported no violations. Inspected rendered desktop and phone screenshots. The additional module shares existing navigation, attempts and replay controls. No extra dependencies. Physical devices, screen readers and human reasoning review remain outstanding. M3 is recorded below.

## M3 review

Evidence Matrix is Case 004. The case teaches dictionary keys and missing-key behavior before a nested count. The first wrong update occurs at index 1. Independent checks reconcile all eight observations and the margins. The optional recording filter ties each cell and margin back to specific examples. The controlled change holds the actual label fixed. No training or inference took place.

Nine Python and ten JavaScript tests passed. Chromium and WebKit completed the extended walkthrough, including M3 offline, failed repair rejection, progress reload and reveal reset. Seven Chromium axe scans reported no violations. Reviewed rendered phone and desktop screenshots including repair comparisons. The case reuses attempt storage and playback controls without adding dependencies. Physical devices, screen readers and human review of explanations remain outstanding. M4 is recorded below.

## M4 review

Case 005 separates an accurate but misleading majority score from a faulty Python recall function. The interactive imbalance exercise holds missed climbers fixed while adding easy examples. The trace exposes parameter binding, early return, caller assignment and printing. The mission requires prioritising recall under an explicit alert budget. All data are synthetic.

Thirteen Python and fifteen JavaScript tests passed. scikit-learn 1.8.0 agreed on all four metrics across 67 inputs, including the three detector runs. Both Chromium and WebKit passed the full walkthrough including offline M4. Nine Chromium axe scans reported no violations. Inspected phone and desktop screenshots and adjusted contrast behind the desk text. The case registry shares replay and progress behavior across cases. No runtime dependencies added.

Remaining limits include browser emulation, no physical iOS or screen reader checks, restricted assignment syntax and human assessment of written explanations. M5 is recorded below.

## M5 review

Case 006 uses genuine browser fits on synthetic football shots. Reviewed the nearest-distance example, learning curves and tabular alternatives. Training-only selection favours one neighbour at 96/96 practice hits, while seven neighbours leads validation at 34/40. A single split suggests a pattern but does not prove a cause.

Corrected a mismatch between the workshop button and its action handler. Seventeen Python and twenty JavaScript tests passed. scikit-learn independently reproduced all 24 training and validation counts. Chromium and WebKit completed the extended offline walkthrough, including locked reload and backup restoration. WebKit ran separately after restarting the local test server. Eleven Chromium axe scans reported no violations. Inspected phone and desktop screenshots. No runtime dependency was added.

Final results vary by attempt. Local state is learner-controlled and unsuitable for secure examinations. Physical devices, screen readers and human reasoning review remain open. M6 is recorded below.

## M6 review

Case 007 uses a deterministic warehouse audit. Reviewed the distinction between exact copies and repeated robots, the prediction deadline, the arithmetic of centring and the limitation of a four-row validation score. The original billing field yields 4/4. The isolated pipeline yields 3/4. Both contaminated and isolated means can yield the same score. A separate perturbation checks whether validation values move the learned centre.

Twenty-one Python and twenty-four JavaScript tests passed with Pandas 2.2.3. All 18 live browser configurations matched the recorded Pandas evidence. Chromium and WebKit passed the extended offline walkthrough. Thirteen Chromium axe scans reported no violations. Inspected desktop and phone screenshots. The implementation uses existing case routing, playback and storage with no browser dependency.

Physical devices, screen readers and human review of explanations remain outstanding. The interpreter supports only the case assignments. No final evaluation or real robot deployment is implied.

## M7 The Broken Pipeline

Case 008 traces lunar telemetry from array shape and missing readings through unit conversion, feature order and training-only scaling. Learners repair three assignments and isolate changes with fixed model weights. Four synthetic validation packets give repaired MAE 1 kg and MSE 1 kg². The separate outlier exercise keeps predictions fixed. Review caught a stale incident figure, now drawn from NumPy evidence, and Boolean readings that could pass numeric coercion.

25 Python and 28 JavaScript tests passed. All eight browser configurations matched NumPy. Chromium and WebKit passed the offline walkthrough and responsive checks. Fifteen Chromium axe scans reported no violations. Reviewed desktop and phone screenshots. Physical iOS, VoiceOver and learner trials remain open. The browser evaluates a limited Python subset locally. Validation results cannot establish final performance.

## M8 The Wrong Clue

Case 009 traces a seeded scikit-learn tree, compares repeated shuffles and tests a refit on the same split. The beacon averages 48 points of importance. Removing it costs two usual matches but recovers eight after reversal. This synthetic stress test cannot establish causality or future performance.

29 Python and 32 JavaScript tests passed. Chromium and WebKit completed the offline walkthrough. All 17 Chromium axe scans reported no violations. Desktop and phone screenshot review caught wrapping on the chart. Adjusted point labels and repeated the M8 checks in both engines. Physical iOS, VoiceOver and learner trials remain open.

## M9 The Confident Liar

Case 010 exposes cancellation in a signed solar forecast score. The learner traces a miss, computes frequencies and a paired Brier score, repairs the loss and compares a fixed calibration lookup with the original forecasts. Validation improves from 0.195 to 0.185 while final Brier worsens from 0.165 to 0.175. The final breakdown supports manual verification.

33 Python and 36 JavaScript tests passed. Counts and individual losses agree exactly. Mean comparisons allow floating-point differences below 1e-12. Chromium and WebKit passed the offline walkthrough. All 19 Chromium axe scans reported no violations. Inspected desktop and phone screenshots and reran M9 in both engines with the final breakdown. Physical iOS, VoiceOver and learner trials remain open.

## M10 The Changing World

Case 011 separates an incorrect denominator from changing wave frequencies and a changing relationship between waves and crossing safety. The early monitor reports 35%. Confirmed matches give 70% provisionally and 55% once all inspections arrive. Both single-change simulations give 85%, requiring evidence beyond accuracy. Learners compare thresholds, check a transient miss and record a follow-up.

37 Python and 40 JavaScript tests passed. Chromium and WebKit completed the offline walkthrough and targeted M10 progress checks. All 21 Chromium axe scans reported no violations. Inspected phone and desktop screenshots. Device emulation cannot verify physical iOS, VoiceOver or learner understanding. These remain open.

## M11 The Unstable Brain

Case 012 contrasts a sign error with instability during correct SGD. The hand-calculated downhill step reduces loss from 4 to 1. Four CPU PyTorch runs use identical starting parameters. The 0.1 run ends with validation loss near 0.0831 after twelve updates. The 1.5 run destabilises and the extreme proposal is rejected before the first update. One deliberately inactive unit supports gradient inspection.

41 Python and 44 JavaScript tests passed with CPU PyTorch 2.16.0. Chromium and WebKit completed the full offline walkthrough and targeted checks of the training chart and activation history. All 23 Chromium axe scans reported no violations. Inspected phone and desktop screenshots. Physical iOS, VoiceOver and learner trials remain open. The browser replays recorded training and evaluates the scalar edit locally.

## M12 Inside the Black Box

Case 013 audits a polar drone energy explanation. The panel reports 26 Wh after discarding the sign of a negative contribution. Signed terms recover 22 Wh. Changing reference groups changes the attribution without changing that prediction. Removing one pack reduces the estimate to 18 Wh. The investigation separates model behaviour from physical causation.

45 Python and 48 JavaScript tests passed with SHAP 0.54.1. Chromium and WebKit completed the full offline walkthrough and targeted checks of both feature orders. All 25 Chromium axe scans reported no violations. Inspected phone and desktop screenshots. Physical iOS, VoiceOver and learner trials remain open. The browser computes the independent linear case locally using a fixed synthetic model.

## M13 The Regression

Case 014 compares a fixed radio telescope model under three settings versions. The candidate meets the ten-point accuracy tolerance but fails the required boundary assertion. Real pytest runs passed on 1.0, failed on 1.1 and passed on 1.1.1. Learners construct a fixture and assertion, repair a comparison, restore the baseline and verify the patch in a local rehearsal.

49 Python and 52 JavaScript tests passed. Chromium and WebKit completed the full offline walkthrough and targeted independent-mode checks. All 27 Chromium axe scans reported no violations. Inspected phone and desktop screenshots. Physical iOS, VoiceOver and learner trials remain open. The ten signals cannot establish future performance.

## M14 · Independent Investigator

Whiteout and Overtime combine two faults each. Learners predict observations, compare competing explanations, test each line independently and design a fresh check. Recorded Python controls verify intermediate and final results. First attempts, repeats and supported work stay separate. Transfer requires human review.

53 Python and 57 JavaScript tests passed. Chromium and WebKit passed the full offline walkthrough, including failed repairs, learner checks, reload and archive masking. Chromium axe checks passed. Inspected both desks and workshops at phone and desktop sizes. Emulation leaves physical iOS, VoiceOver and learner trials open. Synthetic checks cover a limited Python subset.

## M15 · Final Qualification

Last Signal combines a missed threshold with an inflated recall calculation. Two of fifteen supported policies pass validation. One also handles the disjoint final manifest. The learner can export successful and failed locked audits. Four competency estimates depend on evidence. Independent transfer and written reasoning need human review.

56 Python and 63 JavaScript tests passed. Chromium and WebKit completed the full offline walkthrough including download, local reopening, rejection of malformed files, reload and reset. Chromium axe checks passed. Inspected phone and desktop screenshots and checked the specified emulated widths and landscape. All records are synthetic. No network submission, new dependency or public deployment. The local assessment is inspectable and editable outside the app.

Release sign-off remains open for physical devices, VoiceOver, browser storage eviction and beginner observation. Follow TESTING.md. Check whether a beginner can justify holding a release after seeing the remaining misses and false alarms. No further milestone is scheduled.

# Release gates

M0 through M15 are implemented. Release sign-off depends on the physical checks in TESTING.md. Every release inherits AGENTS.md, the investigation contract, accessible device checks, provenance and regression tests. Every new mathematical concept needs a worked numerical example, a labelled visual, plain notation, equivalent Python and a professional use and limitation.

## M0 — Foundation

- Serve a standalone static shell with all eleven destinations, readable phone and tablet layouts and keyboard access. Reopen offline after caching.
- Separate case inputs, recorded trace, learner edits and browser checks. Provide navigation, replay, speed, breakpoints, history and previous state.
- Save versioned local attempts, restore a backup and reject malformed files. Document teaching, technology, competency, evidence and tests. Ship reproducible checks and no paid service.

## M1 — The Miscount

- Present exactly [1,0,1,1,0] and [1,0,0,1,1]. Explain guesses and ground truth before asking for verdicts. Provide worked indexing, counters, loop, comparison, indentation and share examples.
- Reproduce 1.0 from the unconditional increment and locate the first wrong count at index 2. Accept an actual loop edit, trace it and withhold the reference until requested.
- Verify 3 hits, 2 misses, 0.6 and 60%. Compare all prefixes. Reject empty, mismatched and invalid samples. Check one, all, none and mixed examples.
- Require an explanation of unchanged predictions. Resume, export, restore, reset and transfer to an unfamiliar defect without automatic reveal.

## M2 — False Alarm

- Walk through a Boolean threshold decision including a score exactly on the boundary. Predict how moving it changes decisions.
- Count false positives, false negatives and error rate by hand and in Python. Hold scores fixed and justify a threshold with explicit costs on validation data. Check unseen boundary cases.

## M3 — Evidence Matrix

- Build a nested dictionary one observation at a time. Display current keys and teach missing-key handling. Define positive and negative outcomes.
- Label matrix rows and columns. Reconcile all four cells and margins with raw pairs. Test swapped axes, missing classes and invalid labels. Explain why counts alone lack costs.

## M4 — The Forgotten Minority

- Trace a function call, parameters and returned values. Construct an imbalanced example where a majority predictor misses the minority.
- Derive precision, recall and F1 from counts. Specify zero-denominator behavior and cross-check a library implementation. Select a metric for a stated decision.

## M5 — The Memoriser

- Freeze seeded, disjoint training, validation and test partitions. Respect groups and chronology when applicable. Fit only on training observations.
- Compare simple and complex models over sample sizes. Interpret train and validation curves for underfit and overfit. Lock the choice before a single final evaluation and document uncertainty.

## M6 — The Apparent Genius

- Inspect rows in Pandas and identify duplicate entities, future information, target-derived fields and preprocessing fitted across splits in a labelled leakage exercise.
- Rebuild group or chronological partitions and train-only transformations. Assert separation and compare clean validation scores without requiring an improvement.

## M7 — The Broken Pipeline

- Inspect NumPy shapes, missing values, units and feature order at training and inference. Introduce type and missing-method errors with minimal reproductions.
- Share training-fitted normalisation. Reject invalid schemas, test zero variance and confirm equivalent units produce equivalent inputs. Compare MAE and MSE and explain outlier sensitivity.

## M8 — The Wrong Clue

- Train a seeded scikit-learn baseline. Shuffle one validation feature repeatedly and measure changes with their spread.
- Remove one feature and refit under the same split. Investigate correlated proxies and confounding. Explain why predictive importance cannot prove causality.

## M9 — The Confident Liar

- Group probability estimates into stated bins and compare mean confidence with observed frequency. Show empty bins and sample counts.
- Hand-check Brier score and reliability plots for overconfidence and underconfidence. Fit calibration separately from final evaluation and reject out-of-range values.

## M10 — The Changing World

- Compare historical and recent feature distributions with consistent scales. Track delayed labels and performance over time.
- Distinguish input drift from changed label relationships with controlled simulations. Define a monitoring trigger, false alarm risk and a follow-up check.

## M11 — The Unstable Brain

- Calculate one loss, gradient and optimisation step by hand before using PyTorch tensors and automatic differentiation. Check the numerical update.
- Train a small seeded network. Compare learning rates, activation activity and gradient magnitudes. Detect nonfinite updates and dead units. Record optimiser settings and validation behavior.

## M12 — Inside the Black Box

- Contrast local and global attributions with an explicit reference population. Compute SHAP values and check their sum against the model output on the declared scale.
- Change a feasible input and recompute a counterfactual. Document correlated features, instability, model limitations and why explanations do not establish causes.

## M13 — The Regression

- Write Python assertions and pytest fixtures for known failures. Show a red test against a faulty version and green against its repair.
- Version data, model and settings. Compare candidate and baseline on identical inputs with a predefined tolerance. Document promotion or rollback and rehearse restoring the earlier version.

## M14 — Independent Investigator

- Provide previously unseen incidents combining at least two faults. Require tool selection, predicted observations and one-factor experiments.
- Save alternative hypotheses, individual repairs, independent regression results and explanations. Review transfer separately from assisted attempts and remove prior reveals from new attempts.

## M15 — Final Qualification

- Run an independent end-to-end incident with locked final evaluation and assess all four competencies against documented evidence.
- Export and reopen an audit covering report, observations, evidence, hypotheses, Python analysis, diagnosis, repairs, verification, limitations and recommendations.
- Complete educational, scientific, privacy, accessibility, offline, physical device and release reviews. Resolve blocking defects and record residual risks before sign-off.

# Verification

Use Python 3.12 and Node 24. Run `python record.py` and check for unexpected changes to public/data.json. Run `npm test` with no installed packages. The three unittest checks cover original and repaired recordings, branch indexes, invalid inputs and control values. Three node:test checks verify complete snapshot parity for both cases and rejection of invalid data, unsupported edits and misleading counters.

For browser verification run `npm ci`, `npx playwright install --with-deps chromium webkit`, then `npm start`. In another terminal run `npm run browser`. CHROMIUM and WEBKIT can select compatible installed executables. The script refreshes the two Chromium desk screenshots in docs. Use isolated browser profiles. No hosted CI is required.

The browser walkthrough checks horizontal overflow at 375, 390, 430, 768, 820, 1024 and 1440 pixels on the desk and workshop, plus an 844 by 390 desk. It checks reduced motion, keyboard activation, seven lessons, manual evidence, a controlled change, replay controls, breakpoints, first divergence, hints, reveal, bad and good edits, completion, reload, reset, backup round trip, transfer and offline reload. Chromium runs axe on the desk, debugger and workshop.

Before release, test real Safari storage eviction, VoiceOver reading order and live updates, external keyboard navigation and rotation during replay. Review instruction clarity with a beginner. Check that the learner can explain why fixing the evaluator leaves the guesses untouched. Automated checks cannot determine this.

# Build 07 review

M0 foundation and M1 investigation implemented. No M2–M15 implementation. Six earlier project READMEs reviewed read-only. The main addition is the separation of model output, counting logic and independent verification.

- Beginner and educational review found a need for a distinct transfer defect. The football case now compares a prediction with itself. Foundation examples remain available. No learner study conducted.
- Engineering, mathematical and scientific review confirmed first divergence at index 2, unchanged inputs, 3 of 5 correct, 2 misses and 60%. Only deterministic synthetic examples are used. Invalid samples stop before scoring.
- Investigation review caught a blur handler that discarded the first click after editing. Corrected and retested the full flow. Changing the body invalidates completion. Replays archive earlier submissions.
- Visual, mobile and accessibility review included rendered Chromium desktop and phone screenshots. Added a mobile progress label. Both Playwright engines passed the checks in TESTING.md. Three Chromium axe scans reported zero violations. This was browser emulation without physical devices or screen reader verification.
- Maintainability review used a shared interpreter and real CPython parity tests. Three Python and three JavaScript tests passed. Browser checks ran with system Chromium and Playwright WebKit with temporary Linux dependencies.

Remaining risks include limited edit syntax, human grading of written reasoning, local storage loss, finite controls, and assistive technology or mobile browser differences. The installed service worker requires an updated cache key for future changes. Next planned work is M2 False Alarm after review.

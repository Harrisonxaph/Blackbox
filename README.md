# Project Black Box — AI Engineering Detective Laboratory

AI Engineering Academy · Build 07 · Catalogue 03

Audit a satellite developer’s claim of perfect crater detection. Start with **Start investigation**, work through seven short Python examples, check five observations, replay a real scoring script and repair its loop. Use **Independent Challenges** to investigate football decisions with a different logic error. Allow 10–20 minutes per investigation.

![Investigation desk](docs/1440.png)

[Phone layout](docs/390.png) · [Teaching design](EDUCATIONAL_SPEC.md) · [Roadmap](ROADMAP.md) · [Test instructions](TESTING.md)

## Local use

Run `python -m http.server 8100 -b 127.0.0.1 -d public` and open http://127.0.0.1:8100/ in a modern browser. No build, account or runtime dependencies. For a static HTTPS host including Vercel, use the public directory as output with no framework or build command. No deployment is required here.

Load online once and let the service worker finish caching. Reopen the same URL offline. Browser storage eviction or private browsing can remove both cache and progress. Settings exports or restores a local JSON backup. Import replaces stored attempts after confirmation. Keep backups private.

## Scope

M0 through M4. All data are synthetic. CPython 3.12 generated the bundled replays. A limited JavaScript interpreter evaluates edits locally. It accepts a single counter update optionally guarded by one comparison in M1, one score comparison in M2, a two-key dictionary update in M3, or a denominator assignment in M4. No general Python runtime, training, telemetry or network submission of learner inputs. See [architecture](ARCHITECTURE.md) for boundaries and [progress](PROGRESS.md) for outstanding work.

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

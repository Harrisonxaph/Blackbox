# Project Black Box — AI Engineering Detective Laboratory

AI Engineering Academy · Build 07 · Catalogue 03

Audit a satellite developer’s claim of perfect crater detection. Start with **Start investigation**, work through seven short Python examples, check five observations, replay a real scoring script and repair its loop. Use **Independent Challenges** to investigate football decisions with a different logic error. Allow 10–20 minutes per investigation.

![Investigation desk](docs/1440.png)

[Phone layout](docs/390.png) · [Teaching design](EDUCATIONAL_SPEC.md) · [Roadmap](ROADMAP.md) · [Test instructions](TESTING.md)

## Local use

Run `python -m http.server 8100 -b 127.0.0.1 -d public` and open http://127.0.0.1:8100/ in a modern browser. No build, account or runtime dependencies. For a static HTTPS host including Vercel, use the public directory as output with no framework or build command. No deployment is required here.

Load online once and let the service worker finish caching. Reopen the same URL offline. Browser storage eviction or private browsing can remove both cache and progress. Settings exports or restores a local JSON backup. Import replaces stored attempts after confirmation. Keep backups private.

## Scope

M0 and M1 only. All data are synthetic. CPython 3.12 generated the bundled replays. A limited JavaScript interpreter evaluates edits locally. It accepts a single counter update optionally guarded by one comparison. No general Python runtime, training, telemetry or network submission of learner inputs. See [architecture](ARCHITECTURE.md) for boundaries and [progress](PROGRESS.md) for outstanding work.

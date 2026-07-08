# claude-progress — planette

**Initialized:** 2026-07-08  
**Owner / Primary:** Luke (LRahbREAL)  
**Current phase:** v0 Phase 1 (Core Globe + Real-time Illumination) — **IN PROGRESS**  
**Baseline:** Fresh Tauri v2 + Vite + vanilla TS scaffold (completed + committed in this session)

---

## Session Initialization (per global Claude.md)
- Checked for claude-progress.md / TODO.md at start: none existed → created both.
- Read `docs/dev-workspace/v0-initialization-roadmap.md` (full content provided + reviewed).
- Git status at start: on `main`, ahead 1, clean tree.
- Ignored ./.ignore per rules.
- Rust toolchain installed via winget (rustup + stable) because missing at start.
- Tauri scaffold executed with vanilla-ts + v2.

---

## Current Sprint Contract
**This sprint: Start Phase 1 by adding the pure `src/time/sun-position.ts` calculator, focused sun tests, and the ADR decision for the sun authority.**

Scope strictly limited to the sun-calculation slice. No shader, textures, controls, tray, or friend status work in this sprint.

---

## Session: 2026-07-08 — Phase 1 Sun Module Kickoff
- Read `TODO.md`, `claude-progress.md`, `docs/dev-workspace/v0-initialization-roadmap.md`, and architecture docs before coding.
- Confirmed Phase 0 is complete; Phase 1 next slice is the sun/time authority.
- Accepted ADR-0001: pure TypeScript `sun-position.ts` using NOAA-style approximations.
- Added `src/time/sun-position.ts` with `SunState`, subsolar point, unit direction vector, and date-safe helpers.
- Added `src/time/sun-position.test.ts` and `scripts/test-sun-position.mjs`; `npm run test:sun` covers equinox/solstice sanity checks, longitude normalization, unit vector length, and non-mutating input.
- Added `.tmp/` to `.gitignore` for generated test output.
- Verification: `npm run test:sun` passed; `npm run build` passed when rerun outside the sandbox access limitation. Vite still reports the existing Three.js chunk-size warning.

## Next Steps / Handoff (Phase 1)
1. Wire `GlobeScene.ts` lighting to `getSunState()` and remove the static placeholder sun-light position.
2. Add the day/night visual path (`DayNightShader.ts` or equivalent material strategy).
3. Add update cadence and basic controls after lighting is driven by the shared sun module.
4. Keep `friends/status.ts` consuming the same `SunState` shape when Phase 2 begins.

---

## Completed (this session)
- [x] Rust prerequisites resolved (winget Rustlang.Rustup; verified cargo/rustc).
- [x] Ran `npm create tauri-app@latest . -- --yes --force -t vanilla-ts --tauri-version 2`.
- [x] Created `TODO.md` capturing full phased roadmap + current sprint checklist.
- [x] Created this `claude-progress.md`.
- [x] Scaffold files present + customized.
- [x] All Phase 0 items from sprint contract delivered (see TODO.md for checklist).
- [ ] Commit changes.

## In Progress / Blockers
- **PATH for Rust in tool sessions:** Cargo visible only after explicit PATH injection in pwsh (user PATH updated by installer but tool shells may need `$env:Path = ...` or full exe path). End users should have it after install / new terminal.
- May need Microsoft Visual C++ Build Tools for full `tauri build` (common for Tauri on Windows). `cargo check` + dev frontend succeeded; test `npm run tauri dev` in fresh terminal.
- Original docs/ and architecture/ placeholders preserved (good).
- Roadmap currently lives in `docs/dev-workspace/v0-initialization-roadmap.md`. Kept as-is for dev history.
- Bundle size warning (~500kB) due to three.js — acceptable for Phase 0; future optimization noted in roadmap risks.

---

## Next Steps / Handoff (after this sprint)
1. Finish Phase 0 items listed in TODO.md.
2. Run `npm install` then `npm run tauri dev` (user terminal).
3. Visual smoke test: small frameless-ish window, spinning 3D sphere visible.
4. Git commit with message `Sprint: Phase 0 initialization - Tauri scaffold, project files, basic globe widget`.
5. Update roadmap "As-built" if changes deviate.
6. Feed roadmap + progress into next for Phase 1 work.

## Key Invariants to Protect (from roadmap)
- I1 Local-first
- I3 Modular boundaries
- I6 Widget behavior
- I7 No monolith

## Architecture / Docs Notes
- `docs/architecture/` contains only placeholders currently. Roadmap is the source of truth for v0.
- Future: promote architecture-map.md etc. after Phase 0/1.
- No AGENTS.md / local Claude.md yet — using global + this progress file.

## Other
- Package currently named "tauri-app" internally — will rename to "planette".
- Three.js will be added (not in vanilla template).
- Target: clean high-fidelity Earth for v0 (NASA textures later).
- No heavy frameworks (Zustand optional later).

---

**Ready for Phase 0 completion and commit.**

## Post-commit
- Commit hash recorded via `git commit`.
- Next session: update this file with "Session: ..." header, review TODO, proceed to Phase 1.
- User should run in their shell: `npm install` (if lock changed), ensure cargo in PATH, `npm run tauri dev` to see the spinning globe widget.

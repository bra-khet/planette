# Hardening Backlog — planette

**Version:** v1.4 · **Updated:** 2026-07-08 · **Reflects:** `main` (Phase 2 ProfilesStore contract landed)

Ranked anticipatory hardening — smallest changes that remove a *class* of future bugs or make the next feature cheaper. Not a refactor wishlist.

**Scoring:** ROI ≈ (impact on upcoming work × bug likelihood) ÷ cost

---

## Hardening Backlog v1

| Rank | Item | Evidence | Invariant protected | Surgical change | Blast radius | Verification | Non-goals (explicit) |
|------|------|----------|---------------------|-----------------|--------------|--------------|----------------------|
| 1 | **GlobeScene lifecycle on window hide** | Widget runs long-lived (roadmap §10 perf); render loop always runs while page is visible to JS | I6 — low CPU when idle | Pause rAF on `document.visibilitychange` / Tauri focus events; resume on focus | `GlobeScene.ts`, `main.ts` | DevTools performance: no rAF when minimized | **Not** full tray integration or process-level suspend — frontend pause only |
| 2 | **Importer schema gate** | Invariant I5 untested; QR round-trip is Phase 3 deliverable | I5 — canonical import shape | `importer.ts` with `zod` or hand-rolled validator + content-hash `id`; reject partial profiles with explicit error type | `import-export/`, `friends/types.ts` | Fixture tests: valid QR JSON, corrupt JSON, duplicate import | **Not** camera pipeline, clipboard adapter, or qr-code-styling — parser + dedup only |
| 3 | **Tauri capability staging checklist** | Med confidence on IPC; fs/clipboard not yet granted | I1 — local-first offline | Document ordered permission adds in `capabilities/default.json` with matching plugin entries in `lib.rs` | `src-tauri/` config only | `tauri dev` boots after each permission add | **Not** custom Rust commands for profile CRUD — keep logic in TS |

---

## Rejected / deferred (tempting but out of scope)

| Idea | Why rejected |
|------|--------------|
| Migrate `profiles.json` → SQLite now | Roadmap explicitly starts JSON; migration path documented for Phase 5+. Premature schema tooling violates pipeline-native / smallest-change principle. |
| Introduce React + Zustand in Phase 0 | Roadmap allows vanilla TS first; adds bundle weight before globe fidelity proven. Revisit in Phase 2 if UI complexity warrants. |
| Rust-side profile validation | Splits I5 invariant across languages; duplicates schema. Keep importer in TS; Rust stays thin shell. |

---

## Changelog

- `v1.0` (2026-07-08) — Initial backlog from Phase 0 architecture pass. No `bug-archive.md` yet; evidence from roadmap invariants + Phase-2 confidence ledger.
- `v1.1` (2026-07-08) — Sun module landed with focused tests; top hardening item narrowed to globe lighting integration.
- `v1.2` (2026-07-08) — Sun-to-globe lighting integration completed; lifecycle pause is now the top active hardening item.
- `v1.3` (2026-07-08) — Friend status foundation landed; ProfilesStore write-through remains the primary Phase 2 hardening target.
- `v1.4` (2026-07-08) — ProfilesStore write-through contract landed with adapter-backed JSON tests; Tauri fs adapter remains a separate wiring slice.

## Completed hardening

| Item | Evidence |
|------|----------|
| Sun module wired into globe lighting | `GlobeScene` now refreshes `DayNightShader` from `getSunState()`; verified by `npm run test:globe`, visual browser smoke, and `npm run tauri dev` smoke. |
| Friend status consumes shared SunState | `friends/status.ts` derives day/twilight/night from `SunState.direction`; verified by `npm run test:friends`. |
| ProfilesStore write-through contract | `friends/profiles-store.ts` exposes `load()`, `save()`, and `upsertImported()` behind `ProfilesStorageAdapter`; verified by `npm run test:profiles`. |

---

## Resume in a new chat (carry-forward)

```
Hardening backlog v1.4 — top item: pause GlobeScene render loop on hide/minimize before tray behavior lands.
Next Phase 2 item: Tauri fs adapter/capability staging for ProfilesStore, then importer schema gate.
Full table: docs/architecture/hardening-backlog.md.
Run architecture-hardening Phase 3 before starting the next feature slice to re-score items.
```

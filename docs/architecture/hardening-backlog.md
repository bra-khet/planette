# Hardening Backlog — planette

**Version:** v1.6 · **Updated:** 2026-07-08 · **Reflects:** `main` (Phase 2 profile editor/manual friend UI landed)

Ranked anticipatory hardening — smallest changes that remove a *class* of future bugs or make the next feature cheaper. Not a refactor wishlist.

**Scoring:** ROI ≈ (impact on upcoming work × bug likelihood) ÷ cost

---

## Hardening Backlog v1

| Rank | Item | Evidence | Invariant protected | Surgical change | Blast radius | Verification | Non-goals (explicit) |
|------|------|----------|---------------------|-----------------|--------------|--------------|----------------------|
| 1 | **GlobeScene lifecycle on window hide** | Widget runs long-lived (roadmap §10 perf); render loop always runs while page is visible to JS | I6 — low CPU when idle | Pause rAF on `document.visibilitychange` / Tauri focus events; resume on focus | `GlobeScene.ts`, `main.ts` | DevTools performance: no rAF when minimized | **Not** full tray integration or process-level suspend — frontend pause only |
| 2 | **Importer schema gate** | Invariant I5 untested; QR round-trip is Phase 3 deliverable | I5 — canonical import shape | `importer.ts` with `zod` or hand-rolled validator + content-hash `id`; reject partial profiles with explicit error type | `import-export/`, `friends/types.ts` | Fixture tests: valid QR JSON, corrupt JSON, duplicate import | **Not** camera pipeline, clipboard adapter, or qr-code-styling — parser + dedup only |
| 3 | **Friend dot additive renderer** | Manual friends can now persist but are not visible on the globe | I4 — dots are additive overlays; lighting remains sun-driven | Add `globe/friend-dots.ts` consuming imported profiles + status map from state | `globe/`, `state/`, `friends/status.ts` | Add manual friend, see dot/status update without shader changes | **Not** QR/import or label-heavy tooltip system — dots only |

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
- `v1.5` (2026-07-08) — Tauri profiles fs adapter and scoped capability wiring landed; next persistence risk is UI write-through.
- `v1.6` (2026-07-08) — Profile UI write-through landed; next Phase 2 visual risk is additive friend-dot rendering.

## Completed hardening

| Item | Evidence |
|------|----------|
| Sun module wired into globe lighting | `GlobeScene` now refreshes `DayNightShader` from `getSunState()`; verified by `npm run test:globe`, visual browser smoke, and `npm run tauri dev` smoke. |
| Friend status consumes shared SunState | `friends/status.ts` derives day/twilight/night from `SunState.direction`; verified by `npm run test:friends`. |
| ProfilesStore write-through contract | `friends/profiles-store.ts` exposes `load()`, `save()`, and `upsertImported()` behind `ProfilesStorageAdapter`; verified by `npm run test:profiles`. |
| Tauri profiles fs adapter + capability staging | `friends/tauri-profiles-storage.ts`, `src-tauri/src/lib.rs`, and `src-tauri/capabilities/default.json` wire app-data `profiles.json`; verified by `npm run test:profiles-fs` and `cargo check`. |
| Profile UI write-through | `state/store.ts` and `ui/ProfilePanel.ts` persist My Profile and manual friends through `ProfilesStore`; verified by `npm run test:state` and `npm run build`. |

---

## Resume in a new chat (carry-forward)

```
Hardening backlog v1.6 — top item: pause GlobeScene render loop on hide/minimize before tray behavior lands.
Next Phase 2 item: additive friend-dot renderer, then importer schema gate.
Full table: docs/architecture/hardening-backlog.md.
Run architecture-hardening Phase 3 before starting the next feature slice to re-score items.
```

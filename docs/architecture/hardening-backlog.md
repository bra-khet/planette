# Hardening Backlog — planette

**Version:** v1.1 · **Updated:** 2026-07-08 · **Reflects:** `main` (Phase 1 sun module started)

Ranked anticipatory hardening — smallest changes that remove a *class* of future bugs or make the next feature cheaper. Not a refactor wishlist.

**Scoring:** ROI ≈ (impact on upcoming work × bug likelihood) ÷ cost

---

## Hardening Backlog v1

| Rank | Item | Evidence | Invariant protected | Surgical change | Blast radius | Verification | Non-goals (explicit) |
|------|------|----------|---------------------|-----------------|--------------|--------------|----------------------|
| 1 | **Wire sun module into globe lighting before Phase 1 textures** | `src/time/sun-position.ts` now exists, but static lights remain in `GlobeScene.ts` (map §4.1, I4) | I4 — lighting from sun calc only | Inject `SunState` into `GlobeScene`; remove hardcoded `DirectionalLight.position`; keep existing material until shader slice | `globe/`, `time/` only (~80 LOC) | `npm run test:sun`, `npm run build`, visual spot-check light direction | **Not** NASA texture loading, OrbitControls, or shader authoring in same sprint — lighting vector only |
| 2 | **ProfilesStore write-through contract** | Phase-2 Low on persistence; monolith creep risk (roadmap §10) | I3, I5, I7 — one writer, modular boundaries | Scaffold `profiles-store.ts` with `load()`/`save()`/`upsertImported()`; mock fs in tests before Tauri plugin | `friends/` + test script | Unit test round-trip JSON; no UI yet | **Not** SQLite migration, settings merge, or conflict resolution — single JSON file only |
| 3 | **Importer schema gate** | Invariant I5 untested; QR round-trip is Phase 3 deliverable | I5 — canonical import shape | `importer.ts` with `zod` or hand-rolled validator + content-hash `id`; reject partial profiles with explicit error type | `import-export/`, `friends/types.ts` | Fixture tests: valid QR JSON, corrupt JSON, duplicate import | **Not** camera pipeline, clipboard adapter, or qr-code-styling — parser + dedup only |
| 4 | **GlobeScene lifecycle on window hide** | Widget runs long-lived (roadmap §10 perf); Phase 0 rAF always runs | I6 — low CPU when idle | Pause rAF on `document.visibilitychange` / Tauri focus events; resume on focus | `GlobeScene.ts`, `main.ts` | DevTools performance: no rAF when minimized | **Not** full tray integration or process-level suspend — frontend pause only |
| 5 | **Tauri capability staging checklist** | Med confidence on IPC; fs/clipboard not yet granted | I1 — local-first offline | Document ordered permission adds in `capabilities/default.json` with matching plugin entries in `lib.rs` | `src-tauri/` config only | `tauri dev` boots after each permission add | **Not** custom Rust commands for profile CRUD — keep logic in TS |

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

---

## Resume in a new chat (carry-forward)

```
Hardening backlog v1.1 — top item: wire tested sun module into globe lighting before Phase 1 textures.
Next: ProfilesStore contract, importer schema gate, rAF pause on hide, capability staging.
Full table: docs/architecture/hardening-backlog.md.
Run architecture-hardening Phase 3 before starting Phase 1 coding to re-score items.
```

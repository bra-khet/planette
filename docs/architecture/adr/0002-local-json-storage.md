# ADR-0002: Local profile persistence — JSON first

- **Status:** Accepted
- **Date:** 2026-07-08
- **Reflects branch/tag:** `main` (Phase 2 Tauri profiles storage wiring landed)
- **Deciders:** Architecture init session; Phase 2 ProfilesStore implementation session

## Context

v0 needs local-first friend/profile storage with easy manual inspection and QR export alignment. Roadmap §4 specifies `profiles.json` in Tauri app data dir with migration path to SQLite later.

Confirm JSON single-file persistence for v0 vs early SQLite adoption.

## Decision

Use a single JSON document for v0 profile persistence, accessed through `ProfilesStore` and a storage adapter interface. UI, importer, and globe consumers call store APIs; the concrete adapter can be Tauri fs now and a future SQLite-backed implementation later without changing those consumers.

## First-class concern impact

- **Sun calc ↔ globe:** N/A.
- **Visual composition:** Store emits profile list; globe remains additive consumer.
- **Import/export:** Importer writes through store only; JSON on disk matches QR payload schema.
- **State ownership:** `ProfilesStore` sole writer — adapter hides fs vs SQLite.

## Options considered

1. **Single `profiles.json`** — pros: roadmap default, debuggable, zero migration tooling in v0; cons: whole-file rewrite, no concurrent access (irrelevant for single-user widget).
2. **SQLite from Phase 2** — pros: scalable for Phase 5 sync; cons: Rust/JS binding work, overkill for alpha friend count.
3. **localStorage in WebView** — pros: simple; cons: not standard Tauri persistence path, harder backup/export story.

## Consequences

- **Positive:** Phase 2 can ship fast with a Tauri fs adapter only.
- **Negative / accepted cost:** Full-file save races if UI spams writes — mitigate with debounced save in store, not a DB.
- **Follow-ups:** Connect the profile editor and manual friend UI to `createTauriProfilesStore()`.

## References

- Docs: `docs/dev-workspace/v0-initialization-roadmap.md` §4, §5
- Map: `docs/architecture/architecture-map.md` §4.4
- Extension: `docs/architecture/extension-points.md` § Friends & persistence

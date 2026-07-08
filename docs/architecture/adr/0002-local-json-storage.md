# ADR-0002: Local profile persistence — JSON first

- **Status:** Proposed
- **Date:** 2026-07-08
- **Reflects branch/tag:** `main` (pre-Phase 2)
- **Deciders:** Architecture init session

## Context

v0 needs local-first friend/profile storage with easy manual inspection and QR export alignment. Roadmap §4 specifies `profiles.json` in Tauri app data dir with migration path to SQLite later.

**Decision needed:** Confirm JSON single-file persistence for v0 vs early SQLite adoption.

## Decision

**Decision needed:** Accept JSON for v0 if Phase 2 store API is written with a storage adapter interface so SQLite swap does not rewrite UI/globe consumers.

Provisional acceptance of JSON per roadmap — adapter pattern in `ProfilesStore` is the gate.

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

- **Positive:** Phase 2 can ship fast with Tauri fs plugin only.
- **Negative / accepted cost:** Full-file save races if UI spams writes — mitigate with debounced save in store, not a DB.
- **Follow-ups:** Hardening backlog rank #2; add fs permission when store lands.

## References

- Docs: `docs/planette-v0-initialization-roadmap.md` §4, §5
- Map: `docs/architecture/architecture-map.md` §4.4
- Extension: `docs/architecture/extension-points.md` § Friends & persistence
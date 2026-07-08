# ADR-0001: Sun position calculation authority

- **Status:** Accepted
- **Date:** 2026-07-08
- **Reflects branch/tag:** `main` (pre-Phase 1)
- **Deciders:** Architecture init session

## Context

Phase 0 `GlobeScene.ts` uses a fixed `DirectionalLight` position — acceptable placeholder but violates target invariant I4 (lighting from sun calc only). Phase 1 requires real-time terminator lighting and friend day/night status derived from the same solar geometry.

**Decision:** Use a small pure-TypeScript subsolar implementation in `src/time/sun-position.ts`.

Constraints: offline-capable, Node-testable without WebGL, glance-level accuracy (roadmap §10), no network at runtime.

## Decision

Use pure TS in `src/time/sun-position.ts` with NOAA-style approximations — zero dependency, full testability, and no Rust/Tauri IPC dependency for the core solar geometry. The module exposes a `SunState` with the input timestamp, subsolar latitude/longitude, and a unit direction vector for later globe lighting and friend status consumers.

Fallback remains `suncalc` only if Phase 1 visual QA finds unacceptable drift for the v0 "glance" use case.

## First-class concern impact

- **Sun calc ↔ globe:** Central — this ADR defines the single authority both `GlobeScene` and `friends/status.ts` must consume.
- **Visual composition:** No change to dot overlay model.
- **Import/export:** N/A.
- **State ownership:** Sun vector is ephemeral (in-memory per tick), not persisted.

## Options considered

1. **Pure TS `sun-position.ts`** — pros: no dep, easy unit tests, matches roadmap §5; cons: must validate accuracy ourselves.
2. **`suncalc` npm package** — pros: battle-tested; cons: bundle size, external API surface, version pinning.
3. **Rust-side calc via Tauri command** — pros: could share with future mobile; cons: splits invariant across IPC, harder to test from Node, violates thin-Rust principle.

## Consequences

- **Positive:** One `SunState` type unblocks Phase 1 globe + Phase 2 status in parallel.
- **Negative / accepted cost:** Not pursuing sub-arcminute precision or historical time sliders in v0.
- **Follow-ups:** Hardening backlog rank #1; wire `GlobeScene.ts` lighting to `SunState` in the next Phase 1 slice.

## References

- Code: `src/globe/GlobeScene.ts` (static lights, Phase 0 debt)
- Docs: `docs/dev-workspace/v0-initialization-roadmap.md` §5, §7 I4
- Map: `docs/architecture/architecture-map.md` §4.1

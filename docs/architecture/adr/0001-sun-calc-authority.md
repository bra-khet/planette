# ADR-0001: Sun position calculation authority

- **Status:** Proposed
- **Date:** 2026-07-08
- **Reflects branch/tag:** `main` (pre-Phase 1)
- **Deciders:** Architecture init session

## Context

Phase 0 `GlobeScene.ts` uses a fixed `DirectionalLight` position — acceptable placeholder but violates target invariant I4 (lighting from sun calc only). Phase 1 requires real-time terminator lighting and friend day/night status derived from the same solar geometry.

**Decision needed:** Use an existing library (`suncalc` or equivalent) vs a small pure-TypeScript subsolar implementation?

Constraints: offline-capable, Node-testable without WebGL, glance-level accuracy (roadmap §10), no network at runtime.

## Decision

**Decision needed:** Choose library vs custom and lock the `SunState` interface shape before implementing `DayNightShader.ts`.

Leading option: pure TS in `src/time/sun-position.ts` with NOAA-style approximations — zero dependency, full testability. Fallback: `suncalc` if implementation drift or edge-case bugs appear in QA.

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
- **Follow-ups:** Hardening backlog rank #1; remove static lights from `GlobeScene.ts` when decided.

## References

- Code: `src/globe/GlobeScene.ts` (static lights, Phase 0 debt)
- Docs: `docs/planette-v0-initialization-roadmap.md` §5, §7 I4
- Map: `docs/architecture/architecture-map.md` §4.1
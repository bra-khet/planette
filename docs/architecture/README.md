# Architecture docs — planette

**Version:** v1.14 · **Updated:** 2026-07-09
**Status:** Outbound index for living architecture artifacts. This directory wins for *cross-cutting architecture, extension seams, hardening backlog, and ADRs*. It does **not** own v0 product scope — that lives in the roadmap.

---

## Changelog

- `v1.0` (2026-07-08) — Initial architecture-docs index and update standards.
- `v1.1` (2026-07-08) — Updated carry-forward block after Phase 2 `ProfilesStore` contract landed.
- `v1.2` (2026-07-08) — Updated carry-forward block after Phase 2 Tauri profiles fs adapter landed.
- `v1.3` (2026-07-08) — Updated carry-forward block after Phase 2 profile editor/manual friend UI landed.
- `v1.4` (2026-07-08) — Updated carry-forward block after Phase 2 friend dots landed; corrected roadmap link to actual repo path.
- `v1.5` (2026-07-08) — Updated carry-forward block after friend-dot globe anchoring bug fix.
- `v1.6` (2026-07-08) — Updated carry-forward block after the Phase 3 raw JSON importer schema gate landed.
- `v1.7` (2026-07-08) — Updated carry-forward block after importer results gained a state/store persistence bridge.
- `v1.8` (2026-07-08) — Updated carry-forward block after the QR payload generator contract landed.
- `v1.9` (2026-07-08) — Updated carry-forward block after the globe drag rotation bug fix landed.
- `v1.10` (2026-07-08) — Updated carry-forward block after the QR image export preview landed.
- `v1.11` (2026-07-08) — Updated carry-forward block after the raw JSON import UI landed.
- `v1.12` (2026-07-09) — Updated carry-forward block after file/text and QR image file import landed.
- `v1.13` (2026-07-09) — Updated carry-forward block after clipboard image import landed.
- `v1.14` (2026-07-09) — Updated carry-forward block after camera scan import landed; Phase 3 channel adapters complete.

## Index (outbound)

| Doc | Wins for |
|-----|----------|
| [architecture-map.md](./architecture-map.md) | Execution layers, diagrams, first-class concerns, invariants, confidence ledger |
| [extension-points.md](./extension-points.md) | Where new globe/sun/friends/import/ui features plug in |
| [hardening-backlog.md](./hardening-backlog.md) | Ranked anticipatory hardening (ROI-scored) |
| [adr/](./adr/) | Structural decision records |

## Canonical peers (inbound — extend, don't duplicate)

| Doc | Owns |
|-----|------|
| [docs/dev-workspace/v0-initialization-roadmap.md](../dev-workspace/v0-initialization-roadmap.md) | v0 vision, scope, phased roadmap, data model, invariants I1–I7, module map §9 |
| [README.md](../../README.md) | User-facing quick start |
| [TODO.md](../../TODO.md) | Sprint checklist and phase status |
| [claude-progress.md](../../claude-progress.md) | Session timeline and handoff |

When architecture docs and the roadmap disagree on *intent*, the roadmap wins until an ADR supersedes it. When they disagree on *as-built reality*, the architecture map wins — file a roadmap changelog entry.

---

## Update triggers (when to re-run `/architecture-hardening`)

Re-run a full or partial pass when any of these occur:

1. **New execution layer** — e.g. Rust commands surface, worker thread, secondary window.
2. **New persistence class** — JSON → SQLite, settings split, new app-data file.
3. **New import primitive** — sync provider, new QR schema version, additional clipboard format.
4. **New globe concern** — shader pass, atmosphere layer, non-additive overlay that touches lighting.
5. **Invariant violation or repeated bug class** — create `docs/bug-archive.md` when bugs accumulate; feed Phase 3.
6. **Phase landing** — update map + confidence ledger after each roadmap phase deliverable.

---

## Version policy

- **architecture-map.md:** `vMAJOR.MINOR` — MINOR for refresh, MAJOR for layer/persistence/import primitive add/remove.
- **extension-points.md / hardening-backlog.md:** independent version per registry.
- **ADRs:** immutable once Accepted; supersede with new ADR number.
- Every living doc: dated changelog at top + **Resume in a new chat** block at bottom.

---

## Standards

1. **Update-don't-duplicate:** Grep `docs/` before creating a file. Cross-link canonical owners; architecture-map is an index, not a re-host of roadmap §4 data models.
2. **Evidence citations:** Assertions cite `file:line`, roadmap §, or ADR. Unverified claims go in the confidence ledger as Low.
3. **Diagrams:** Mermaid in architecture-map; spot-check against code after each phase.
4. **Carry-forward blocks:** ≤20 lines, paste-ready for cold AI sessions.
5. **Skill adaptation:** The `architecture-hardening` skill was ported from a Chrome MV3 project. Planette equivalents:
   - preview↔bake → **sun calc↔globe lighting**
   - message contracts → **import/export contracts**
   - six CSP contexts → **WebView + Rust shell + local FS + peer artifacts**
   - Update `.agents/skills/architecture-hardening/references/repo-map.md` when the skeleton shifts.

---

## Resume in a new chat (carry-forward)

```
planette architecture docs index: docs/architecture/README.md v1.14.
Start: architecture-map.md (v3.8) → docs/dev-workspace/v0-initialization-roadmap.md §7–9 → extension-points.md.
Phase 3 channel adapters complete: file/QR image + clipboard + camera + raw JSON + QR export; Phase 4 polish/packaging next.
Skill: architecture-hardening (adapted for Tauri, not Chrome extension).
```

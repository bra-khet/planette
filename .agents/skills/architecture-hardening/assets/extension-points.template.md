<!--
  TEMPLATE — copy to docs/architecture/extension-points.md.
  This registry answers "where does a NEW <thing> plug in, and what must I keep
  in sync?" Each seam versions independently (e.g. "Globe rendering — v2") so you
  can cite a precise contract from a future chat. UPDATE in place; bump the seam's
  version when its contract changes. Delete this comment after first fill.
-->

# Extension Points — planette

**Version:** v1.0 · **Updated:** `<YYYY-MM-DD>` · **Reflects:** `<branch-or-tag>`
**Status:** Canonical registry of integration seams. Pair with
`docs/architecture/architecture-map.md` (the spine) and
`docs/dev-workspace/v0-initialization-roadmap.md` (v0 scope).

> For each seam: the **files to touch**, the **contract** to satisfy, the
> **sync points** (places that must change together), and whether a new instance
> needs **both a sun-calc path and a globe render path** (the sun↔globe promise).

---

## Globe rendering — v1

- **Extend visuals:** `src/globe/GlobeScene.ts`, `src/globe/DayNightShader.ts`.
- **Add friend markers:** `src/globe/friend-dots.ts` — receives profiles + status;
  never parses QR or reads filesystem.
- **Sun-driven lighting?** YES — consume `src/time/sun-position.ts`; no ad-hoc
  `Date` math in `GlobeScene`.
- **Sync points:** sun vector type ↔ shader uniforms ↔ status thresholds.
- **Gotcha:** dispose dot meshes on profile delete; widget runs long-lived.

## Sun / time — v1

- **Add calculation:** `src/time/sun-position.ts` — pure, Node-testable.
- **Consumers:** globe shader, `friends/status.ts`, optional HUD clock.
- **Sun↔globe?** YES — single `SunState` per tick for lighting and status.
- **Sync points:** subsolar point ↔ `THREE.Vector3` direction ↔ twilight constants.
- **Gotcha:** remove static `DirectionalLight` from Phase 0 when this lands.

## Friends & persistence — v1

- **CRUD:** `src/friends/profiles-store.ts` — sole writer to `profiles.json`.
- **Types:** `src/friends/types.ts` — schema changes start here.
- **Status:** `src/friends/status.ts` — sun module + lat/lon → day/night/twilight.
- **Sync points:** types ↔ importer validation ↔ QR payload ↔ dot renderer.
- **Gotcha:** manual add and QR import both call store APIs — no parallel writes.

## Import / export — v1

- **Unified entry:** `src/import-export/importer.ts` — `importProfile(Blob | string, source)`.
- **QR export:** `src/import-export/qr-generator.ts` — `qr-code-styling` + center icon.
- **Adapters:** `clipboard.ts`, `camera-scan.ts` — thin; delegate to importer.
- **Sun↔globe?** N/A — but importer must not touch `GlobeScene`; emit store event only.
- **Sync points:** QR schema ↔ `types.ts` ↔ dedup hash; record `source` + `importedAt`.
- **Gotcha:** offer raw JSON fallback; phone-scan QA for stylized QR.

## UI surfaces — v1

- **Panels:** `src/ui/*` — FriendsPanel, Settings, QRPreviewModal.
- **Bootstrap:** `src/main.ts` — globe lifecycle separate from panel open/close.
- **State:** `src/state/store.ts` — UI and globe subscribe; no cross-import spaghetti.
- **Sync points:** `data-tauri-drag-region` in `index.html` ↔ frameless drag.
- **Gotcha:** split panels per roadmap §9 — avoid monolith App file.

## Tauri / OS integration — v1

- **Window:** `tauri.conf.json` + Rust commands for always-on-top, tray, close behavior.
- **Permissions:** `capabilities/default.json` — stage fs/clipboard with plugin init in `lib.rs`.
- **Rule:** keep profile parsing in TS; Rust stays thin shell.
- **Sync points:** capability scopes ↔ plugin registration ↔ `@tauri-apps/api` adapters.

## Sync providers (post-v0) — stub

- **Interface:** `SyncProvider` behind flag; `LocalOnly` + `QRManual` first.
- **Rule:** never bypass `ProfilesStore` — not in v0 scope.

---

## How to extend this registry

When a feature introduces a genuinely new seam, add a `## <Seam> — vN` section.
When an existing seam's contract changes, bump its version and note what changed.
Grep `docs/` first — extend an existing seam if the contract matches.

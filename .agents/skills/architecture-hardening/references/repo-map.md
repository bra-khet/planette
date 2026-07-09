# Repo map — durable skeleton (orientation seed)

> **Purpose:** 60-second re-orientation for any session running `architecture-hardening` on **planette**. Stable skeleton — rarely changes. The **detailed, versioned** view is `docs/architecture/architecture-map.md`. When this seed and the living map disagree, the living map wins for current detail; fix this seed only when the skeleton shifts.

Verify file paths before relying on them.

---

## What the product is

A **Tauri v2** desktop widget (`tauri.conf.json`, Vite frontend in `src/`). A small frameless window shows a **Three.js** globe with real-time day/night illumination. Users share approximate location profiles via **stylized QR codes** and see friends as dots with awake/asleep/twilight status. **Local-first**, no accounts, Windows primary.

3-phase *user* mental model: **Glance → Share → Import**.

**Current phase:** v0 Phase 3 in progress — sun-driven globe with drag rotation, friend profile/status domain, `ProfilesStore`, Tauri app-data `profiles.json` adapter, profile/manual friend UI, globe friend dots, the raw JSON importer schema gate, the importer-to-store state bridge, the pure QR export payload generator, styled QR preview/download UI, minimal raw JSON import UI, file/text + QR image file import, and clipboard image import are as-built. Camera scan and tray are next.

## Execution layers (and why boundaries matter)

| Layer | Runtime | Responsibility | Key entry |
|-------|---------|----------------|-----------|
| **WebView** | Vite + TS | Globe, UI, sun calc, import logic | `src/main.ts`, `src/globe/GlobeScene.ts` |
| **Rust shell** | Tauri v2 | Window, fs plugin, plugins for clipboard/tray staged | `src-tauri/src/lib.rs` |
| **App data** | Filesystem | `profiles.json` (Phase 2+) | `src/friends/profiles-store.ts`, `src/friends/tauri-profiles-storage.ts` |
| **Peer artifacts** | QR / JSON / clipboard | Sharing primitive | `src/import-export/*` |

Capabilities: `src-tauri/capabilities/default.json`. Window: `tauri.conf.json` (320×320, frameless).

## The four first-class concerns (the spine)

First-class concerns for planette (this skill was migrated from a browser-extension variant):

1. **Sun calc ↔ globe lighting.** `src/time/sun-position.ts` is sole authority; globe shader and friend status both consume it. See map §4.1.
2. **Visual composition.** Globe base → optional atmosphere → friend dots → HUD. Dots are additive, parented under the rotating globe root, and never drive lighting. `src/globe/`, `index.html` `#hud`.
3. **Import/export contracts.** Single `importProfile()` in `src/import-export/importer.ts`; all paths normalize to `ImportedProfile`. `src/friends/types.ts`.
4. **State ownership.** `ProfilesStore` sole writer to `profiles.json`. Settings separate. See map §4.4.

## Key directories

```
src/
├── globe/           GlobeScene.ts + DayNightShader.ts + friend-dots.ts + globe-drag-controls.ts (as-built)
├── time/            sun-position.ts (as-built)
├── friends/         types.ts, status.ts, profiles-store.ts, tauri-profiles-storage.ts (as-built)
├── import-export/   importer.ts + import-actions.ts + file-import.ts + clipboard.ts + qr-generator.ts + qr-preview.ts (as-built schema/action/file/clipboard/payload/QR preview contracts); camera-scan (planned)
├── ui/              ProfilePanel.ts (as-built profile/manual friend/share/import panel); more panels/modals planned
├── state/           store.ts (as-built profile + imported-profile state bridge)
└── main.ts          bootstrap

src-tauri/           lib.rs, tauri.conf.json, capabilities/
docs/
├── dev-workspace/v0-initialization-roadmap.md   # v0 scope — wins on product intent
└── architecture/                         # cross-cutting map, extension points, ADRs
```

## Canonical docs (win on their topic — extend, don't duplicate)

| Doc | Owns |
|-----|------|
| `docs/dev-workspace/v0-initialization-roadmap.md` | v0 scope, roadmap, data model, invariants |
| `docs/architecture/architecture-map.md` | Cross-cutting architecture, diagrams, confidence |
| `docs/architecture/extension-points.md` | Integration seams |
| `docs/architecture/hardening-backlog.md` | Ranked hardening |
| `docs/architecture/adr/` | Structural decisions |
| `claude-progress.md` | Session timeline |

## Build / verify quick reference

- `npm install`
- `npm run tauri dev` — requires Rust/cargo in PATH
- `npm run build` — `tsc && vite build`
- `npm run test:profiles` — adapter-backed profile document store
- `npm run test:profiles-fs` — Tauri app-data profiles adapter
- `npm run test:state` — profile UI state bridge
- `npm run test:dots` — additive globe friend-dot markers
- `npm run test:importer` — raw JSON/text import schema gate
- `npm run test:qr` — QR export payload + styled preview contracts round-tripping through importer
- Prefer project tooling; avoid bare `python` in Codex workspaces per global rules.

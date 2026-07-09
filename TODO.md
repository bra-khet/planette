# TODO — planette

**Project:** planette (little planet desktop buddy)  
**Current phase:** Phase 4 complete — **v0.0.1-alpha released**  
**Status:** Alpha core loop signed off; optional Phase 5 / beta hardening next  
**Date:** 2026-07-09

---

## Sprint Contract (this exchange)
This sprint: Wrap v0.0.1-alpha — finalize QA sign-off, release notes, and project status docs.

---

## Phase 0 Checklist (Initialization)
- [x] Tauri v2 project scaffolded via `npm create tauri-app@latest` (vanilla-ts template)
- [x] Customize names/identifiers (planette, correct bundle id)
- [x] Update tauri.conf.json: small frameless widget window (320x320), resizable, alwaysOnTop toggle ready
- [x] Configure capabilities/permissions skeleton (core + window; fs/clipboard staged for Phase 2+)
- [x] Add Three.js + @types/three; replace template UI with minimal Three.js spinning sphere (hello-world globe)
- [x] Basic widget styling / CSS (frameless friendly, dark globe bg, drag region)
- [x] Create initial folder structure under `src/` matching §9 (globe/ populated with GlobeScene; others + .gitkeep)
- [x] Update README.md: one-paragraph vision, link to roadmap, "Status: v0 in progress"
- [x] Create claude-progress.md and TODO.md (and any other project docs)
- [x] (deferred) Copy/organize roadmap — kept in docs/dev-workspace/ + copied to docs/planette-v0-initialization-roadmap.md per doc's own "next steps"
- [x] Ensure `npm run tauri dev` launches: frontend + cargo check clean (full GUI run in user terminal with cargo in PATH)
- [x] Git commit: "Sprint: Phase 0 initialization - scaffold + basic globe widget + project files"

## Phase 1 — Core Globe + Real-time Illumination
- [x] Implement sun position calculator (`src/time/sun-position.ts`)
- [x] Add focused Node-testable coverage for sun calc (`npm run test:sun`)
- [x] Accept ADR-0001: pure TypeScript sun-position authority
- [x] Three.js globe shader/lighting driven by sun vector (`src/globe/DayNightShader.ts`)
- [x] Add focused shader wiring coverage (`npm run test:globe`)
- [x] Auto-update sun uniform loop in `GlobeScene`
- [x] Drag rotate controls (`src/globe/globe-drag-controls.ts`)
- [x] Auto-rotate toggle + speed (via settings)
- [x] Always-on-top toggle (settings + capability)
- [ ] (deferred post-alpha) Tray icon + menu, minimize on close
- Deliverable: Live day/night globe — **done for alpha**

## Phase 2 — Friends Data Model + Local Storage + Basic UI
- [x] Shared friend/profile types (`src/friends/types.ts`)
- [x] Basic day/night/twilight status calculation from `SunState` (`src/friends/status.ts`)
- [x] Focused friend status tests (`npm run test:friends`)
- [x] ProfilesStore JSON contract with injected storage adapter (`src/friends/profiles-store.ts`)
- [x] Focused profiles store tests (`npm run test:profiles`)
- [x] Tauri fs adapter + app-data `profiles.json` wiring (`src/friends/tauri-profiles-storage.ts`)
- [x] Focused Tauri profiles adapter tests (`npm run test:profiles-fs`)
- [x] Profile state bridge (`src/state/store.ts`)
- [x] Focused profile state tests (`npm run test:state`)
- [x] My Profile editor (displayName + locations)
- [x] Manual add friend (name + lat/lon)
- [x] Render dots on globe + status
- [x] Local persistence through `createTauriProfilesStore()`

## Phase 3 — Stylized QR Export + Unified Import
- [x] Unified importer schema gate (`src/import-export/importer.ts`) for raw JSON/text payloads
- [x] Stable deterministic content id + source/importedAt provenance
- [x] Focused importer tests (`npm run test:importer`)
- [x] Importer-to-store/state bridge (`ProfilesStateController.addImportedProfile()`)
- [x] QR export payload generator contract (`src/import-export/qr-generator.ts`)
- [x] qr-code-styling for export with center icon
- [x] QR preview + SVG/PNG export formats
- [x] Copy QR image to clipboard
- [x] Minimal raw JSON import UI path
- [x] File/text import adapter
- [x] QR image file import adapter
- [x] Clipboard image adapter
- [x] Camera scan adapter
- [x] Camera continuous-scan UX (settle delay + throttled probe + preview/cancel)

## Phase 4 — Polish, Integration, Packaging & Alpha
- [x] Performance: pause globe render loop when document is hidden
- [x] Hover/click tooltips on friend dots (name + status + rough local time)
- [x] Pin selection UX (toggle / switch / no hover steal; auto-rotate pause while pinned)
- [x] Better visuals: soft atmosphere limb glow
- [x] Error handling & empty states (friends/places/QR/globe first-run hints)
- [x] Basic settings persistence (`settings.json`: auto-rotate, speed, always-on-top + privacy note)
- [x] Seed missing/blank `settings.json` with defaults on first load
- [x] README + help + privacy
- [x] Manual QA checklist signed off
- [x] Windows installer build (QA 7.2 Pass)
- [x] Release notes: `docs/releases/v0.0.1-alpha.md`
- [ ] Optional clouds / further palette polish (post-alpha)

## Phase 5 — Optional Beta Hardening
- [ ] Tray icon + minimize-on-close
- [ ] Richer panel pointer / context-menu interactions
- [ ] Camera “in use / unavailable” guidance
- [ ] Terminator sunrise/sunset directional stylization
- [ ] Night-side atmosphere shade refinement
- [ ] Optional clouds / palette polish
- [ ] Public GitHub release packaging polish (if publishing)

See full details and invariants in `docs/dev-workspace/v0-initialization-roadmap.md`.  
Release notes: `docs/releases/v0.0.1-alpha.md`.

---

## Future ideas (not current sprint)

### Terminator motion / sunrise–sunset stylization
- **Ask (2026-07-09):** Optional setting or visual treatment that clearly indicates **which way** the day/night terminator is moving — where daybreak is arriving vs where night is advancing.
- **Intent:** Nothing gaudy. Prefer subtle shader/stylization cues (e.g. warmer dawn-side band, cooler dusk-side band, soft motion suggestion, or asymmetric terminator blend) so the viewer can tell sunrise from sunset at a glance.
- **Related existing aspirations:** Roadmap already emphasizes “at a glance” terminator intuition and Phase 4 visual polish (atmosphere, palette). This is a **directional readability** refinement on top of the current day/night split.
- **Out of scope until scheduled:** Parked for post-alpha visual pass.

### Richer pointer / context-menu interactions
- **Ask (2026-07-09 QA):** Explicit **Copy QR** button works; user wants more native-feeling right-click / menu interactions later (panel surfaces, not just globe-suppressed context menus).
- **Out of scope until scheduled:** Full custom context menus; keep Copy button as the supported clipboard path for alpha.

### Camera “in use” guidance
- **Ask (2026-07-09 QA):** When another app (e.g. OBS) holds the camera, scan fails opaquely; polite “camera in use?” / unavailable hint would help.
- **Out of scope until scheduled:** Small camera-scan chrome polish.

---

## Quick Commands
- `npm install`
- `npm run test:sun`
- `npm run test:globe`
- `npm run test:friends`
- `npm run test:profiles`
- `npm run test:profiles-fs`
- `npm run test:state`
- `npm run test:dots`
- `npm run test:importer`
- `npm run test:qr`
- `npm run test:settings`
- `npm run tauri dev`  (note: requires cargo/rust in PATH)
- `npm run tauri build`  (Windows installer / package)
- After changes to Rust: may need rebuild

## Notes
- Local-first, no accounts, QR for sharing in v0.
- Primary target: Windows desktop widget.
- Keep modular from day 1 — no monolith.
- Use project .gitignore (Tauri template provides good base + node/rust ignores).

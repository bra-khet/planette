# TODO — planette

**Project:** planette (little planet desktop buddy)  
**Current phase:** Phase 1 — Core Globe + Real-time Illumination  
**Status:** In progress  
**Date:** 2026-07-08

---

## Sprint Contract (this exchange)
This sprint: Wire `getSunState()` into `GlobeScene` through a procedural day/night shader so dev launches show a visible terminator. Do not add textures, drag controls, tray behavior, or friend status in this exchange.

Do not expand beyond this Phase 1 sun-to-globe lighting slice.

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

## Phase 1 — Core Globe + Real-time Illumination (next)
- [x] Implement sun position calculator (`src/time/sun-position.ts`)
- [x] Add focused Node-testable coverage for sun calc (`npm run test:sun`)
- [x] Accept ADR-0001: pure TypeScript sun-position authority
- [x] Three.js globe shader/lighting driven by sun vector (`src/globe/DayNightShader.ts`)
- [x] Add focused shader wiring coverage (`npm run test:globe`)
- [x] Auto-update sun uniform loop in `GlobeScene`
- Controls (drag rotate, auto-rotate toggle, presets)
- Window polish: always-on-top toggle, tray icon + menu, minimize on close
- Deliverable: Live day/night globe

## Phase 2 — Friends Data Model + Local Storage + Basic UI
- FriendsStore / ProfilesStore (JSON via Tauri fs)
- My Profile editor
- Manual add friend
- Render dots on globe + status
- Local persistence

## Phase 3 — Stylized QR Export + Unified Import
- qr-code-styling for export with center icon
- Unified importer supporting clipboard image, file, text, camera
- QR preview + multiple export formats

## Phase 4 — Polish, Integration, Packaging & Alpha
- Tooltips, visuals (atmosphere), perf, error states, settings
- Windows installer build
- README + help + privacy
- QA checklist

## Phase 5 — Optional Beta Hardening
- ...

See full details and invariants in `docs/dev-workspace/v0-initialization-roadmap.md`.

---

## Quick Commands
- `npm install`
- `npm run test:sun`
- `npm run test:globe`
- `npm run tauri dev`  (note: requires cargo/rust in PATH)
- After changes to Rust: may need rebuild

## Notes
- Local-first, no accounts, QR for sharing in v0.
- Primary target: Windows desktop widget.
- Keep modular from day 1 — no monolith.
- Use project .gitignore (Tauri template provides good base + node/rust ignores).

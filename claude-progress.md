# claude-progress — planette

**Initialized:** 2026-07-08  
**Owner / Primary:** bra-khet  
**Current phase:** v0.0.1-alpha **RELEASED** (Phase 4 core complete)  
**Baseline:** Fresh Tauri v2 + Vite + vanilla TS scaffold (completed + committed in this session)

---

## Session Initialization (per global Claude.md)
- Checked for claude-progress.md / TODO.md at start: none existed → created both.
- Read `docs/dev-workspace/v0-initialization-roadmap.md` (full content provided + reviewed).
- Git status at start: on `main`, ahead 1, clean tree.
- Ignored ./.ignore per rules.
- Rust toolchain installed via winget (rustup + stable) because missing at start.
- Tauri scaffold executed with vanilla-ts + v2.

---

## Current Sprint Contract
**This sprint: Wrap v0.0.1-alpha — finalize QA sign-off, release notes, status docs, tag readiness.**

---

## Session: 2026-07-08 — Phase 1 Sun Module Kickoff
- Read `TODO.md`, `claude-progress.md`, `docs/dev-workspace/v0-initialization-roadmap.md`, and architecture docs before coding.
- Confirmed Phase 0 is complete; Phase 1 next slice is the sun/time authority.
- Accepted ADR-0001: pure TypeScript `sun-position.ts` using NOAA-style approximations.
- Added `src/time/sun-position.ts` with `SunState`, subsolar point, unit direction vector, and date-safe helpers.
- Added `src/time/sun-position.test.ts` and `scripts/test-sun-position.mjs`; `npm run test:sun` covers equinox/solstice sanity checks, longitude normalization, unit vector length, and non-mutating input.
- Added `.tmp/` to `.gitignore` for generated test output.
- Verification: `npm run test:sun` passed; `npm run build` passed when rerun outside the sandbox access limitation. Vite still reports the existing Three.js chunk-size warning.

## Next Steps / Handoff (Phase 1)
1. Add basic controls after lighting is driven by the shared sun module: drag rotate, auto-rotate toggle, and presets.
2. Decide whether the next visual slice is NASA day/night textures or a cleaner procedural style pass.
3. Add window polish: always-on-top toggle, tray icon/menu, minimize-on-close.
4. Keep `friends/status.ts` consuming the same `SunState` shape when Phase 2 begins.

## Session: 2026-07-08 — Phase 1 Sun-to-Globe Lighting
- Preserved pre-existing user edit in `docs/dev-workspace/v0-initialization-roadmap.md` (repo URL/hash update).
- Added `src/globe/DayNightShader.ts`, a procedural shader material with daylight, night, twilight, and subtle guide-line styling.
- Replaced `GlobeScene` placeholder lights with `getSunState()` + `updateDayNightMaterial()` refreshes; shader uniform updates every second.
- Added `src/globe/DayNightShader.test.ts` and `scripts/test-day-night-shader.mjs`; exposed as `npm run test:globe`.
- Visual smoke: local browser rendered the globe with a clear terminator and grid lines.
- Desktop smoke: `npm run tauri dev` reached `target\debug\planette.exe` after injecting Cargo into PATH for the tool shell; smoke process was stopped afterward.
- Verification: `npm run test:globe`, `npm run test:sun`, and `npm run build` passed. Vite still reports the known Three.js chunk-size warning.

## Session: 2026-07-08 — Phase 2 Friend Data/Status Foundation
- User reviewed the sun-driven globe and approved continuing along the v0 roadmap.
- Started Phase 2 with pure domain code only: `src/friends/types.ts` and `src/friends/status.ts`.
- Added roadmap-shaped profile types: `ProfileLocation`, `MyProfile`, `ImportedProfile`, and `ImportSource`.
- Added day/night/twilight classification based on the dot product between profile location vectors and shared `SunState.direction`.
- Added labels matching roadmap language: "Day side (likely active)", "Night side (likely sleeping)", and "Twilight/transition".
- Added `src/friends/status.test.ts` and `scripts/test-friend-status.mjs`; exposed as `npm run test:friends`.
- Next slice: `ProfilesStore` / local JSON persistence via Tauri fs, with store tests before UI.

## Session: 2026-07-08 — Phase 2 ProfilesStore Contract
- Continued Phase 2 from the friend data/status foundation after context compaction.
- Added `src/friends/profiles-store.ts` with a tested `ProfilesStore` boundary: `load()`, `save()`, `upsertImported()`, `ProfilesDocument`, and an injected `ProfilesStorageAdapter`.
- Added lightweight validation so malformed `profiles.json` content fails loudly instead of being overwritten with empty data.
- Added `src/friends/profiles-store.test.ts` and `scripts/test-profiles-store.mjs`; exposed as `npm run test:profiles`.
- Accepted ADR-0002 in practice: JSON-first storage for v0, with the adapter seam preserved for Tauri fs now and SQLite later if needed.
- Next slice: implement the Tauri app-data fs adapter/capability wiring for `profiles.json`, then start the profile editor/manual friend UI.

## Session: 2026-07-08 — Phase 2 Tauri Profiles Storage Wiring
- Added `src/friends/tauri-profiles-storage.ts`, a Tauri fs adapter for the existing `ProfilesStore` contract.
- The adapter reads/writes `profiles.json` relative to `BaseDirectory.AppData`, maps missing files to `null`, creates the app-data directory before writes, and exposes `createTauriProfilesStore()`.
- Added `src/friends/tauri-profiles-storage.test.ts` and `scripts/test-tauri-profiles-storage.mjs`; exposed as `npm run test:profiles-fs`.
- Installed `@tauri-apps/plugin-fs` and `tauri-plugin-fs`; registered the Rust plugin in `src-tauri/src/lib.rs`.
- Scoped `src-tauri/capabilities/default.json` to `fs:allow-read-text-file`, `fs:allow-write-text-file`, `fs:allow-mkdir`, and `fs:scope` for app-data `profiles.json`.
- Verification included TypeScript adapter tests and `cargo check` after fetching `tauri-plugin-fs v2.5.1`.
- Next slice: start the Phase 2 UI/state bridge for My Profile editing and manual friend entry.

## Session: 2026-07-08 — Phase 2 Profile Editor + Manual Friend UI
- Added `src/state/store.ts`, a vanilla `ProfilesStateController` that loads/saves through `ProfilesStore`, appends My Profile locations, and creates `manual` imported friends.
- Added deterministic manual friend profile creation with source/import timestamp metadata and coordinate validation.
- Added `src/state/store.test.ts` and `scripts/test-profile-state.mjs`; exposed as `npm run test:state`.
- Added `src/ui/ProfilePanel.ts`, a compact overlay panel for editing My Profile display name, adding profile locations, and manually adding friends by name/lat/lon.
- Mounted the panel from `src/main.ts` with `new ProfilesStateController(createTauriProfilesStore())`; UI does not touch Tauri fs directly.
- Updated `index.html` and `src/styles.css` for the profile panel while keeping the globe canvas as the primary view.
- Next slice: render persisted imported friends as additive globe dots with status, or start the importer schema gate before QR work.

## Session: 2026-07-08 — Phase 2 Friend Dot Renderer
- Added `src/globe/friend-dots.ts`, a small additive marker renderer that converts imported profile locations into status-colored Three.js dot meshes.
- Added `src/globe/friend-dots.test.ts` and `scripts/test-friend-dots.mjs`; exposed as `npm run test:dots`.
- Updated `GlobeScene` with `setImportedProfiles()`, a disposable friend-dot group, and status refreshes tied to the existing sun-state cadence.
- Subscribed `main.ts` to `ProfilesStateController` snapshots so persisted manual/imported friends render as globe dots after profile load.
- Visual smoke: Vite dev served locally; Playwright with local Chrome injected one sample friend and confirmed marker count plus nonblank screenshot pixels at desktop and widget viewports.
- Verification: `npm run test:dots`, `npm run test:globe`, `npm run test:friends`, `npm run test:state`, `npm run test:sun`, `npm run test:profiles`, `npm run test:profiles-fs`, and `npm run build` passed.
- Phase 2 is now complete. Next clean slice: Phase 3 importer schema gate (`importProfile()` parser, schema validation, stable/dedup id), before QR generator or camera/clipboard adapters.

## Session: 2026-07-08 — BUG FIX: Friend Dot Globe Anchoring
- QA finding: friend dots rendered at the right latitude/longitude point initially, but stayed fixed on screen while the globe mesh rotated beneath them.
- Root cause: `GlobeScene` parented `friendDotsGroup` directly to the scene while only the globe mesh was auto-rotating.
- Fix: `createFriendDotsGroup(parent)` can now attach to a globe root, and `GlobeScene` creates the dot group as a child of the rotating globe mesh.
- Added regression coverage in `src/globe/friend-dots.test.ts`: a marker's world position now changes when its globe root rotates.
- Browser smoke: local Chrome confirmed `friendDotsGroup.parent === globe` and a marker moved from front `z=1.035` to side `x=1.035` after a 90-degree globe rotation.
- Verification: `npm run test:dots`, `npm run test:globe`, `npm run test:friends`, and `npm run build` passed.
- Commit: `Sprint: Fix friend dot globe anchoring`.

## Session: 2026-07-08 — Phase 3 Importer Schema Gate
- Refreshed `TODO.md`, `claude-progress.md`, and `docs/dev-workspace/v0-initialization-roadmap.md`; architecture docs pointed to importer schema validation as the next Phase 3 seam.
- Added `src/import-export/importer.ts` with pure `importProfile(input, source, options)` support for raw JSON strings and text-like `Blob` inputs.
- The importer validates/normalizes shared `MyProfile` payloads, trims display names/locations/notes, rejects corrupt JSON and partial profiles with `ProfileImportError`, ignores spoofed `id/source/importedAt`, and returns canonical `ImportedProfile` records.
- Added deterministic content-derived `profile-...` ids that are stable across JSON property order, whitespace, source channel, and import timestamp.
- Added `src/import-export/importer.test.ts` and `scripts/test-importer.mjs`; exposed as `npm run test:importer`.
- Verification: `npm run test:importer`, `npm run test:profiles`, `npm run test:state`, `npm run test:dots`, and `npm run build` passed.
- Commit: `Sprint: Phase 3 importer schema gate`.
- Next clean slice: route importer results through the existing state/store mutation path, or build QR export payload generation before channel adapters.

## Session: 2026-07-08 — Phase 3 Importer-to-Store Bridge
- User confirmed `terminals/1.txt` was handled/gitignored and asked for the next documented Phase 3 slice.
- Refreshed `TODO.md`, `claude-progress.md`, the roadmap, and architecture docs; hardening backlog ranked importer-to-store bridge as the next clean slice.
- Added `ProfilesStateController.addImportedProfile(profile)` so canonical `ImportedProfile` records persist through the existing state/controller path and `ProfilesStore.upsertImported()`.
- Routed `addManualFriend()` through the same imported-profile method, preserving the existing manual add behavior while removing a future parallel write path.
- Extended `src/state/store.test.ts` so a real `importProfile()` result is appended through state and a same-id imported profile replaces instead of duplicating.
- Verification: `npm run test:state`, `npm run test:importer`, `npm run test:profiles`, `npm run test:dots`, and `npm run build` passed.
- Commit: `Sprint: Phase 3 importer-to-store bridge`.
- Next clean slice: QR payload generator contract (`qr-generator.ts` payload serialization that round-trips through `importProfile()`), before QR styling/image/channel adapters.

## Session: 2026-07-08 — Phase 3 QR Payload Generator Contract
- User committed the importer-to-store bridge after the previous session hit the usage-limit approval cutoff; latest git log confirmed `Sprint: Phase 3 importer-to-store bridge` is on `main`.
- Refreshed `TODO.md`, `claude-progress.md`, the roadmap, and architecture docs; hardening backlog ranked the QR payload generator contract as the next clean Phase 3 import/export slice.
- Added `src/import-export/qr-generator.ts` with `createProfileExportPayload(profile, { now })` and `ProfileExportError`.
- The generator validates and trims `MyProfile`, emits compact single-line JSON, stamps a fresh `exportedAt`, omits spoofed/import-only fields by construction, and stays independent of QR image libraries, UI, Tauri, and storage.
- Added `src/import-export/qr-generator.test.ts` and `scripts/test-qr-generator.mjs`; exposed as `npm run test:qr`.
- Baseline verification before the slice: `npm run test:state` and `npm run test:importer` passed.
- Sprint verification after implementation: `npm run test:qr`, `npm run test:importer`, `npm run test:state`, `git diff --check`, and `npm run build` passed.
- Commit: `Sprint: Phase 3 QR payload generator contract`.
- Next clean slice: QR image styling/preview using the payload generator, or minimal raw JSON import UI through `importProfile()` + `addImportedProfile()`.

## Session: 2026-07-08 — BUG FIX: Globe Drag Rotation
- User QA finding: the canvas showed the click/drag cursor but dragging did not rotate the globe.
- Root cause: `src/styles.css` advertised `cursor: grab`, but `GlobeScene` had no pointer/mouse drag controls; the code comment still said drag controls had not landed.
- Added `src/globe/globe-drag-controls.ts`, a small pointer controller that captures primary drags, applies pointer deltas to the existing globe root rotation, clamps vertical rotation, and disposes its listeners.
- Wired `GlobeScene` to create/dispose `GlobeDragControls` against the same globe root used by auto-rotation and friend-dot anchoring.
- Added `src/globe/globe-drag-controls.test.ts` and folded it into `npm run test:globe`; the test was red before implementation because the controls module did not exist, then green after the fix.
- Updated canvas CSS with `touch-action: none` so pointer drags reach the control layer.
- Verification: `npm run test:globe`, `npm run test:dots`, `git diff --check`, and `npm run build` passed.
- Commit: `Sprint: Fix globe drag rotation`.

## Session: 2026-07-08 — Phase 3 QR Image Export Preview
- Refreshed `TODO.md`, `claude-progress.md`, the v0 roadmap, and architecture carry-forward docs before starting the next Phase 3 slice.
- Installed `qr-code-styling` and added `src/import-export/qr-preview.ts`, a thin wrapper that turns `createProfileExportPayload()` output into styled QR options/previews/downloads.
- Added a default embedded planette center icon while preserving `myProfile.avatarIcon` as an override for future profile/avatar UI.
- Extended `npm run test:qr` with `src/import-export/qr-preview.test.ts`; the new test was red before `qr-preview.ts` existed and then green after implementation.
- Added a compact Share QR section to `ProfilePanel` with preview plus SVG/PNG download actions; UI still reads profile state through `ProfilesStateController` and does not touch storage directly.
- Verification: `npm run test:qr`, `npm run test:importer`, `npm run test:state`, `git diff --check`, and `npm run build` passed.
- Commit: `Sprint: Phase 3 QR image export preview`.
- Next clean slice: minimal raw JSON import UI path through `importProfile()` + `ProfilesStateController.addImportedProfile()`, before QR image decoding/clipboard/camera adapters.

## Session: 2026-07-08 — Phase 3 Raw JSON Import UI
- Refreshed `TODO.md`, `claude-progress.md`, the v0 roadmap, and architecture docs before starting the next Phase 3 slice.
- Added `src/import-export/import-actions.ts` with `importProfileText()`, a small wrapper that parses raw pasted JSON through `importProfile()` and persists through `ProfilesStateController.addImportedProfile()`.
- Added `src/import-export/import-actions.test.ts` and folded it into `npm run test:importer`; the test was red before `import-actions.ts` existed and then green after implementation.
- Added a compact Import JSON section to `ProfilePanel` with a textarea and import button; successful imports reset the form and show the imported profile name.
- Verification: `npm run test:importer`, `npm run test:state`, `npm run test:qr`, `git diff --check`, and `npm run build` passed.
- Commit: `Sprint: Phase 3 raw JSON import UI`.
- Next clean slice: QR image/channel adapters one at a time, likely file/text import first or QR image decode plumbing before clipboard/camera permissions.

## Session: 2026-07-09 — Phase 3 File + QR Image Import Adapter
- Refreshed `TODO.md`, `claude-progress.md`, the architecture map, extension points, and hardening backlog before starting the next Phase 3 channel slice.
- Installed `jsqr` for WebView-side QR image decoding; no Rust parsing or new Tauri capabilities were added.
- Added `src/import-export/file-import.ts`, a file channel adapter that reads `.json`/text files as `source='json'` and decodes image files to QR payload text as `source='qr'`, then persists through `importProfileText()` and `ProfilesStateController.addImportedProfile()`.
- Added `src/import-export/file-import.test.ts` and folded it into `npm run test:importer`; the test was red before `file-import.ts` existed and then green after implementation.
- Added a compact file picker to `ProfilePanel` for `.json`, `.txt`, PNG, JPEG, and WebP profile imports.
- Verification: `npm run test:importer`, `npm run test:state`, `npm run test:qr`, and `npm run build` passed.
- Commit: `2536bfc Sprint: Phase 3 file and QR image import adapter`.
- Next clean slice: clipboard image adapter or camera scan adapter, both feeding decoded text/blob data into the same importer/state bridge.

## Session: 2026-07-09 — Phase 3 Clipboard Image Import Adapter
- Refreshed `TODO.md`, `claude-progress.md`, the v0 roadmap, and architecture docs before starting the next Phase 3 channel slice.
- Preserved local QA tweaks already in the worktree, including SVG QR image file acceptance, darker QR finder-pattern dots for decoder reliability, and pending display-name preservation when adding a first My Profile place.
- Added `src/import-export/clipboard.ts`, a thin clipboard image adapter that reads the first image from `navigator.clipboard.read()`, decodes QR payloads via the existing file/QR import path, and persists through `ProfilesStateController.addImportedProfile()`.
- Added `src/import-export/clipboard.test.ts` and folded it into `npm run test:importer`; the test was red before `clipboard.ts` existed and then green after implementation.
- Added an `Import clipboard image` button to `ProfilePanel`; UI remains decoupled from storage, Tauri fs, and globe rendering.
- Verification: `npm run test:importer`, `npm run test:state`, `npm run test:qr`, `npm run test:profiles`, `git diff --check`, and `npm run build` passed.
- Next clean slice: camera scan adapter or Phase 4-oriented polish/hardening, depending on roadmap priority after camera import lands.

## Session: 2026-07-09 — Phase 3 Camera Scan Import Adapter
- Refreshed `TODO.md`, `claude-progress.md`, the v0 roadmap, and architecture docs before starting the last Phase 3 channel adapter.
- Added `src/import-export/camera-scan.ts`, a thin webcam adapter that captures a camera frame via `getUserMedia`, decodes QR payloads through the existing `file-import.ts`/`jsqr` path, and persists through `ProfilesStateController.addImportedProfile()`.
- Exposed injectable frame/media seams for tests, plus `startCameraPreview()` for reusable stream lifecycle (open → capture → stop tracks).
- Added `src/import-export/camera-scan.test.ts` and folded it into `npm run test:importer`; the test was red before `camera-scan.ts` existed and then green after implementation.
- Added a `Scan camera QR` button to `ProfilePanel` beside clipboard import; UI remains decoupled from storage, Tauri fs, and globe rendering. No new Tauri capabilities or extra QR libraries.
- Verification: `npm run test:importer`, `npm run test:state`, `npm run test:qr`, and `npm run build` passed.
- Phase 3 channel adapters (file, clipboard image, camera, raw JSON, QR export) are now complete. Next clean slice: Phase 4 polish (tooltips, atmosphere, settings, packaging) or continuous-scan UX polish if camera one-shot capture needs a live preview modal.

## Session: 2026-07-09 — Camera Continuous Scan + Phase 4 Visibility Pause
- User QA: one-shot laptop camera scan worked against a phone QR but felt awkward; asked for slightly more delay and/or continuous scanning without bogging performance; richer on-screen scan indicator deferred to a future pass.
- Upgraded `camera-scan.ts` with `importProfileCameraScan()`: settle delay (700ms), throttled ImageData probes (~450ms), max decode width 640, timeout/cancel codes, and status callbacks.
- Exported `tryDecodeQrImageData()` from `file-import.ts` so continuous scans avoid PNG re-encode each tick.
- ProfilePanel now shows a compact live preview + status/hint + Cancel while scanning.
- Phase 4 first slice: `GlobeScene` pauses `requestAnimationFrame` on `document.visibilitychange` when hidden, resumes with a forced sun refresh, and keeps explicit `stop()` from being overridden by focus flips.
- Added `src/globe/globe-visibility.test.ts` into `npm run test:globe`.
- Verification: `npm run test:importer`, `npm run test:globe`, and `npm run build` passed.
- Next clean slice: friend-dot hover/click tooltips (name + status + rough local time).

## Session: 2026-07-09 — Friend-dot tooltips + terminator future note
- User confirmed visibility-pause QA: minimized widget stops drawing (blank in capture apps) and resumes with correct globe state; treated as expected.
- Documented future idea (not this sprint): subtle terminator motion / sunrise–sunset stylization so daybreak vs nightfall direction is readable at a glance (`TODO.md` Future ideas + hardening backlog rank 3).
- Added `src/globe/friend-dot-tooltip.ts` with pure rough local-time formatting (`UTC + lon/15h`), DOM render/position helpers, raycast pick, and `FriendDotTooltipController` (hover + click-to-pin, hides while dragging).
- Friend dots now include a larger invisible pick sphere; `GlobeScene` mounts a compact absolute tooltip on the canvas host and rebinds after sun/status mesh rebuilds.
- Tests: `src/globe/friend-dot-tooltip.test.ts` folded into `npm run test:dots`.
- Verification: `npm run test:dots`, `npm run test:globe`, and `npm run build` passed.
- Next clean slice: Phase 4 atmosphere/visual polish, empty states, or basic settings persistence.

## Session: 2026-07-09 — BUG FIX: Friend-dot click pin
- User QA: hover tooltips worked; click on a friend dot did nothing and dismissed the hover tooltip. Globe still rotated on drag afterward.
- Root cause: `GlobeDragControls` treated any primary pointerdown as an active drag (`isDragging() === true`) before the tooltip handler ran, so pin-on-pointerdown returned early; subsequent move then cleared the unpinned hover tooltip.
- Fix: drag engages only after a small movement slop; tooltip pins/unpins on low-slop pointerup (click), keeps pinned tooltips while rotating, and dismisses on empty click.
- Verification: `npm run test:globe`, `npm run test:dots`, and `npm run build` passed.

## Session: 2026-07-09 — Friend-dot pin pauses auto-rotate
- User clarified desired pin UX: click a friend dot to open a sticky tooltip and hold the view so they can read without chasing the mouse; click empty space to dismiss.
- Confirmed prior pin-open/dismiss behavior; added idle auto-rotate pause while `friendDotTooltip.isPinned()` so the globe no longer drifts under a pinned readout. Manual drag remains available while pinned.
- Intended behavior documented on `FriendDotTooltipController`.

## Session: 2026-07-09 — Pin selection UX + atmosphere glow
- User refinement: while pinned, hover must not steal tooltips; click same pin toggles off; click another pin switches selection (stay paused); empty click still dismisses.
- Added pure `resolveFriendDotClickSelection()` and wired controller: hover disabled while pinned; click rules for pin/switch/unpin.
- Phase 4 visual slice: soft fresnel atmosphere shell (`createAtmosphereMesh`) parented to the globe, plus slightly stronger limb rim in the day/night shader.
- Verification: `npm run test:dots`, `npm run test:globe`, and `npm run build` passed.
- Next clean slice: empty states / settings persistence, or further palette/clouds polish.

## Session: 2026-07-09 — Empty states + settings persistence
- User confirmed pin selection UX + atmosphere glow; night-side limb shade refinement parked as easy-later polish (hardening rank 5).
- Added `src/settings/settings-store.ts` with defaults, normalize/merge, `update()`, and `effectiveAutoRotateSpeed()`.
- Added Tauri app-data adapter for `settings.json` + capability scope alongside `profiles.json`.
- Added `SettingsStateController`, window always-on-top bridge (`window-prefs.ts`), and `GlobeScene.applySettings()`.
- Profile panel: Settings section (auto-rotate, speed presets, always-on-top) + privacy note; richer empty copy for places/friends/QR; globe empty-hint when no imported friends.
- Tests: `npm run test:settings` (store, tauri adapter, controller, empty-states, window-prefs).
- Next clean slice: README/help/privacy pack + manual QA checklist, or Windows installer build.

## Session: 2026-07-09 — Seed settings.json + README/QA wrap-up
- User QA: missing `settings.json` errored until created by hand; saves worked once the file existed.
- BUG FIX: `SettingsStore.load()` seeds defaults when missing/blank; broader Windows-friendly `isMissingFileError` (cannot find the file / non-Error shapes).
- Expanded `README.md` (help, privacy, data on disk, commands); added `docs/manual-qa-checklist.md`.
- Verification: `npm run test:settings`, `npm run build`.
- Next clean slice: Windows installer build.

## Session: 2026-07-09 — Clipboard QR copy path (QA 3.4)
- User QA: Import clipboard image blocked because OS right-click Copy over the profile panel does nothing useful; right-click on globe copies a transparent planet frame instead of a QR.
- Root cause: no first-class “put QR PNG on clipboard” path; WebView context menus are the wrong surface (globe canvas vs non-image panel UI).
- Added `copyProfileQrImageToClipboard()` / `getProfileQrPngBlob()`; ProfilePanel **Copy** button + right-click on QR preview; suppress context menu on globe canvas; short QR help + checklist/README notes.
- Verification: `npm run test:qr`, `npm run test:importer`, `npm run build`.

## Session: 2026-07-09 — Always-on-top capability fix (QA 5.3)
- Manual QA: almost full green; always-on-top toggle saved but did not keep window above others.
- Root cause: `core:window:default` includes `allow-is-always-on-top` (read) but not `allow-set-always-on-top` (write).
- Fix: add capability permission; verify via `isAlwaysOnTop` after set; toggle surfaces failures in panel status.
- Parked future notes: richer panel right-click UX; camera-in-use blurb (TODO Future ideas).
- Verification: `npm run test:settings`, `npm run build`.

## Session: 2026-07-09 — v0.0.1-alpha release wrap
- User confirmed 5.3 always-on-top Pass and 4.7 pin-drag Pass; core loop complete.
- Finalized manual QA checklist sign-off; wrote `docs/releases/v0.0.1-alpha.md`.
- Updated README, TODO, roadmap, hardening backlog to alpha-released / Phase 5 next.
- Suggested git tag: `v0.0.1-alpha` (annotated from release notes).
- Next optional work: tray, richer pointer UX, visual polish — not blocking alpha.

---

## Completed (this session)
- [x] Rust prerequisites resolved (winget Rustlang.Rustup; verified cargo/rustc).
- [x] Ran `npm create tauri-app@latest . -- --yes --force -t vanilla-ts --tauri-version 2`.
- [x] Created `TODO.md` capturing full phased roadmap + current sprint checklist.
- [x] Created this `claude-progress.md`.
- [x] Scaffold files present + customized.
- [x] All Phase 0 items from sprint contract delivered (see TODO.md for checklist).
- [ ] Commit changes.

## In Progress / Blockers
- **PATH for Rust in tool sessions:** Cargo visible only after explicit PATH injection in pwsh (user PATH updated by installer but tool shells may need `$env:Path = ...` or full exe path). End users should have it after install / new terminal.
- May need Microsoft Visual C++ Build Tools for full `tauri build` (common for Tauri on Windows). `cargo check` + dev frontend succeeded; test `npm run tauri dev` in fresh terminal.
- Original docs/ and architecture/ placeholders preserved (good).
- Roadmap currently lives in `docs/dev-workspace/v0-initialization-roadmap.md`. Kept as-is for dev history.
- Bundle size warning (~500kB) due to three.js — acceptable for Phase 0; future optimization noted in roadmap risks.

---

## Next Steps / Handoff (after this sprint)
1. Finish Phase 0 items listed in TODO.md.
2. Run `npm install` then `npm run tauri dev` (user terminal).
3. Visual smoke test: small frameless-ish window, spinning 3D sphere visible.
4. Git commit with message `Sprint: Phase 0 initialization - Tauri scaffold, project files, basic globe widget`.
5. Update roadmap "As-built" if changes deviate.
6. Feed roadmap + progress into next for Phase 1 work.

## Key Invariants to Protect (from roadmap)
- I1 Local-first
- I3 Modular boundaries
- I6 Widget behavior
- I7 No monolith

## Architecture / Docs Notes
- `docs/architecture/` contains only placeholders currently. Roadmap is the source of truth for v0.
- Future: promote architecture-map.md etc. after Phase 0/1.
- No AGENTS.md / local Claude.md yet — using global + this progress file.

## Other
- Package currently named "tauri-app" internally — will rename to "planette".
- Three.js will be added (not in vanilla template).
- Target: clean high-fidelity Earth for v0 (NASA textures later).
- No heavy frameworks (Zustand optional later).

---

**Ready for Phase 0 completion and commit.**

## Post-commit
- Commit hash recorded via `git commit`.
- Next session: update this file with "Session: ..." header, review TODO, proceed to Phase 1.
- User should run in their shell: `npm install` (if lock changed), ensure cargo in PATH, `npm run tauri dev` to see the spinning globe widget.

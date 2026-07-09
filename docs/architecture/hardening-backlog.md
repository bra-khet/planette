# Hardening Backlog — planette

**Version:** v1.20 · **Updated:** 2026-07-09 · **Reflects:** `main` (empty states + settings)

Ranked anticipatory hardening — smallest changes that remove a *class* of future bugs or make the next feature cheaper. Not a refactor wishlist.

**Scoring:** ROI ≈ (impact on upcoming work × bug likelihood) ÷ cost

---

## Hardening Backlog v1

| Rank | Item | Evidence | Invariant protected | Surgical change | Blast radius | Verification | Non-goals (explicit) |
|------|------|----------|---------------------|-----------------|--------------|--------------|----------------------|
| 1 | **README + help + privacy pack + manual QA checklist** | Phase 4 packaging alpha; privacy note lives in settings UI but docs/checklist still thin | I1/I2 — local-first + privacy by default | Expand README/help copy; short manual QA path for share→import→dots | `README.md`, docs | New user can run, share QR, import friend without guessing | **Not** full docs site |
| 2 | **Windows installer build** | Roadmap Phase 4 deliverable; `tauri build` not yet smoke-proven in CI/user path | I6 — shippable widget | Confirm MSVC/tooling, produce MSI/NSIS, note release steps | `src-tauri/`, docs | Installer runs on clean Windows smoke | **Not** auto-update CDN |
| 3 | **Richer camera scan indicator chrome** | Continuous scan has compact preview/status; user noted a clearer “what’s going on” affordance may still help | I5 — keep decode on importer path | Optional reticle/progress overlay on `camera-scan-shell` only | `ui/ProfilePanel.ts`, CSS | Scan state is obvious without reading status text alone | **Not** new QR libraries or Rust camera plugins |
| 4 | **Terminator motion / sunrise–sunset stylization** | User request 2026-07-09: day/night split is clear, but **direction of travel** (where daybreak arrives vs night advances) is not | I4 — lighting still from sun calc only | Subtle asymmetric dawn/dusk band or soft directional cue in `DayNightShader` (+ optional settings toggle later) | `globe/DayNightShader.ts`, maybe settings later | Viewer can tell which terminator edge is sunrise vs sunset without math | **Not** gaudy arrows, weather sim, or replacing sun authority |
| 5 | **Night-side atmosphere shading refinement** | User QA 2026-07-09: limb glow good; night side reads too uniformly blue | I4 — lighting still from sun calc | Soften night limb / shade atmosphere with sun vector | `DayNightShader.ts` | Night limb feels shaded, not flat blue | **Not** full Earth textures |

---

## Rejected / deferred (tempting but out of scope)

| Idea | Why rejected |
|------|--------------|
| Migrate `profiles.json` → SQLite now | Roadmap explicitly starts JSON; migration path documented for Phase 5+. Premature schema tooling violates pipeline-native / smallest-change principle. |
| Introduce React + Zustand in Phase 0 | Roadmap allows vanilla TS first; adds bundle weight before globe fidelity proven. Revisit in Phase 2 if UI complexity warrants. |
| Rust-side profile validation | Splits I5 invariant across languages; duplicates schema. Keep importer in TS; Rust stays thin shell. |

---

## Changelog

- `v1.0` (2026-07-08) — Initial backlog from Phase 0 architecture pass. No `bug-archive.md` yet; evidence from roadmap invariants + Phase-2 confidence ledger.
- `v1.1` (2026-07-08) — Sun module landed with focused tests; top hardening item narrowed to globe lighting integration.
- `v1.2` (2026-07-08) — Sun-to-globe lighting integration completed; lifecycle pause is now the top active hardening item.
- `v1.3` (2026-07-08) — Friend status foundation landed; ProfilesStore write-through remains the primary Phase 2 hardening target.
- `v1.4` (2026-07-08) — ProfilesStore write-through contract landed with adapter-backed JSON tests; Tauri fs adapter remains a separate wiring slice.
- `v1.5` (2026-07-08) — Tauri profiles fs adapter and scoped capability wiring landed; next persistence risk is UI write-through.
- `v1.6` (2026-07-08) — Profile UI write-through landed; next Phase 2 visual risk is additive friend-dot rendering.
- `v1.7` (2026-07-08) — Friend-dot renderer landed; next Phase 3 risk is importer schema validation before QR/channel adapters.
- `v1.8` (2026-07-08) — Friend-dot anchoring bug fixed; renderer now treats dots as globe-local children rather than scene-fixed siblings.
- `v1.9` (2026-07-08) — Importer schema gate landed; next import risk is routing canonical results through the existing state/store writer.
- `v1.10` (2026-07-08) — Importer-to-store state bridge landed; next import risk is making exported QR payloads match the schema gate before image styling.
- `v1.11` (2026-07-08) — QR payload generator contract landed; next export risk is turning the tested payload into a visible QR preview/artifact without bypassing the payload contract.
- `v1.12` (2026-07-08) — QR image export preview landed; next import risk is a minimal raw JSON UI path before richer QR/image channel adapters.
- `v1.13` (2026-07-08) — Minimal raw JSON import UI landed; next import risk is decoding QR/image and channel-specific inputs into the same importer/state bridge.
- `v1.14` (2026-07-09) — File/text and QR image file import landed; next import risk is clipboard image and camera scan adapters.
- `v1.15` (2026-07-09) — Clipboard image import landed through a thin WebView adapter; next import risk is the camera scan adapter.
- `v1.16` (2026-07-09) — Camera scan import landed through a thin WebView `getUserMedia` adapter; Phase 3 channel adapters complete; top hardening item returns to GlobeScene lifecycle pause.
- `v1.17` (2026-07-09) — Continuous camera scan + GlobeScene visibility pause landed; next Phase 4 risk is friend-dot tooltips.
- `v1.18` (2026-07-09) — Friend-dot tooltips landed; terminator motion stylization parked as future visual idea; next Phase 4 risk is atmosphere/visual polish.
- `v1.19` (2026-07-09) — Pin selection UX + atmosphere limb glow landed; next Phase 4 risk is empty states / settings.
- `v1.20` (2026-07-09) — Empty states + settings persistence landed; next Phase 4 risks are README/QA pack and Windows installer.

## Completed hardening

| Item | Evidence |
|------|----------|
| Sun module wired into globe lighting | `GlobeScene` now refreshes `DayNightShader` from `getSunState()`; verified by `npm run test:globe`, visual browser smoke, and `npm run tauri dev` smoke. |
| Friend status consumes shared SunState | `friends/status.ts` derives day/twilight/night from `SunState.direction`; verified by `npm run test:friends`. |
| ProfilesStore write-through contract | `friends/profiles-store.ts` exposes `load()`, `save()`, and `upsertImported()` behind `ProfilesStorageAdapter`; verified by `npm run test:profiles`. |
| Tauri profiles fs adapter + capability staging | `friends/tauri-profiles-storage.ts`, `src-tauri/src/lib.rs`, and `src-tauri/capabilities/default.json` wire app-data `profiles.json`; verified by `npm run test:profiles-fs` and `cargo check`. |
| Profile UI write-through | `state/store.ts` and `ui/ProfilePanel.ts` persist My Profile and manual friends through `ProfilesStore`; verified by `npm run test:state` and `npm run build`. |
| Friend dot additive renderer | `globe/friend-dots.ts`, `GlobeScene.setImportedProfiles()`, and `main.ts` snapshot subscription render status-colored imported locations; verified by `npm run test:dots`, adjacent suites, build, and local Chrome smoke. |
| Friend dot globe anchoring | `GlobeScene` now parents `friendDotsGroup` to the rotating globe mesh; regression verified by `npm run test:dots` and local Chrome scene smoke. |
| Importer schema gate | `import-export/importer.ts` validates raw JSON/text into canonical `ImportedProfile` records with stable ids and explicit errors; verified by `npm run test:importer`. |
| Importer-to-store state bridge | `ProfilesStateController.addImportedProfile()` persists canonical imports through `ProfilesStore.upsertImported()`; verified by `npm run test:state`. |
| QR payload generator contract | `import-export/qr-generator.ts` emits compact validated `MyProfile` payloads that round-trip through `importProfile()`; verified by `npm run test:qr`. |
| QR image export preview | `import-export/qr-preview.ts` wraps `qr-code-styling`, and `ProfilePanel` previews/downloads SVG/PNG QR artifacts from the canonical payload; verified by `npm run test:qr`, `npm run test:state`, and `npm run build`. |
| Raw JSON import UI path | `import-export/import-actions.ts` and `ProfilePanel` route pasted JSON through `importProfile()` and `ProfilesStateController.addImportedProfile()`; verified by `npm run test:importer`, `npm run test:state`, and `npm run build`. |
| File + QR image import adapter | `import-export/file-import.ts` reads JSON/text files and decodes QR image files with `jsqr`, then persists through the existing importer/state bridge; verified by `npm run test:importer`, `npm run test:state`, `npm run test:qr`, and `npm run build`. |
| Clipboard image import adapter | `import-export/clipboard.ts` reads copied QR image Blobs through the browser clipboard API, delegates to `file-import.ts`, and persists through the existing importer/state bridge; verified by `npm run test:importer`, `npm run test:state`, and `npm run test:qr`. |
| Camera scan import adapter | `import-export/camera-scan.ts` captures webcam frames via `getUserMedia` / `startCameraPreview()`, delegates to `file-import.ts`, and persists through the existing importer/state bridge; verified by `npm run test:importer`, `npm run test:state`, and `npm run test:qr`. |
| Camera continuous-scan UX | `importProfileCameraScan()` settles, probes ImageData on a throttle, downscales to 640px, and ProfilePanel shows preview/status/cancel; verified by `npm run test:importer`. |
| GlobeScene visibility pause | `GlobeScene` pauses rAF while `document.hidden`, resumes with a forced sun refresh, and keeps explicit `stop()` sticky; verified by `npm run test:globe`. |
| Friend-dot tooltips | `friend-dot-tooltip.ts` + larger pick spheres show name/status/rough local-ish time on hover/click; verified by `npm run test:dots` and `npm run build`. |
| Pin selection UX | Click pin / re-click toggle / switch pins / no hover steal while pinned + auto-rotate pause; verified by `npm run test:dots`. |
| Atmosphere limb glow | Fresnel atmosphere shell + stronger globe rim in `DayNightShader`; verified by `npm run test:globe`. |
| Empty states + settings persistence | `settings.json` via `SettingsStore` + Tauri adapter; empty-state copy for friends/places/QR/globe; auto-rotate + always-on-top prefs; verified by `npm run test:settings` and `npm run build`. |

---

## Resume in a new chat (carry-forward)

```
Hardening backlog v1.20 — top item: README + help + privacy pack / manual QA checklist (then Windows installer).
Empty states + settings persistence done; terminator sunrise/sunset stylization and night-limb shade refinement remain parked.
Full table: docs/architecture/hardening-backlog.md.
Run architecture-hardening before starting the next feature slice to re-score items.
```

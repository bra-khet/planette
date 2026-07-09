# Extension Points — planette

**Version:** v1.16 · **Updated:** 2026-07-09 · **Reflects:** `main` (camera scan import adapter)
**Status:** Canonical registry of integration seams. Pair with `docs/architecture/architecture-map.md` (cross-cutting spine) and `docs/dev-workspace/v0-initialization-roadmap.md` (v0 scope and data model).

> For each seam: **files to touch**, **contract** to satisfy, **sync points** (must change together), and whether a new instance needs **both a sun-calc path and a globe render path** (the sun↔globe fidelity promise).

---

## Globe rendering — v1

- **Extend visuals/controls:** `src/globe/GlobeScene.ts` (scene graph, rAF loop), `src/globe/DayNightShader.ts` (procedural day/night material), `src/globe/globe-drag-controls.ts` (pointer drag rotation).
- **Add friend markers:** `src/globe/friend-dots.ts` — receives `ImportedProfile[]` + `SunState`, derives status through `friends/status.ts`, anchors the dot group under the rotating globe root, and never parses QR or reads filesystem directly.
- **Friend-dot tooltips:** `src/globe/friend-dot-tooltip.ts` — hover/click DOM tooltips (name, place, status, rough local-ish time from longitude); `GlobeScene` mounts the controller and rebinds after marker rebuilds.
- **Sun-driven lighting?** YES — any lighting change must consume `src/time/sun-position.ts` output, not ad-hoc `Date` math in `GlobeScene`.
- **Sync points:** sun vector type ↔ shader uniforms ↔ `friends/status.ts` thresholds ↔ drag/auto-rotation on the shared globe root.
- **Gotcha:** Dot meshes are replaced and disposed by `syncFriendDotsGroup()`; future delete/edit UI must keep that disposal path intact and keep markers parented to the rotating globe root. Drag controls must continue rotating that same root, not a camera-only proxy.

## Sun / time — v1

- **Add calculation or refresh policy:** `src/time/sun-position.ts` — pure functions, Node-testable (`scripts/test-sun.mjs` per roadmap).
- **Consumers:** `GlobeScene` / `DayNightShader`, `friends/status.ts`, optional HUD clock display.
- **Sun↔globe?** YES — single module, single timestamp per tick; do not fork "display sun" vs "status sun".
- **Sync points:** subsolar lat/lon ↔ `THREE.Vector3` direction ↔ twilight band constants in `status.ts`.
- **Gotcha:** `GlobeScene` and `friends/status.ts` now consume the same `SunState` shape; future status consumers should not duplicate solar math.

## Friends & persistence — v1

- **CRUD / load / save:** `src/friends/profiles-store.ts` — adapter-backed `ProfilesStore` contract is as-built; `src/friends/tauri-profiles-storage.ts` writes `profiles.json` in Tauri app data.
- **Types:** `src/friends/types.ts` — `ProfileLocation`, `MyProfile`, `ImportedProfile`; schema changes bump this file first.
- **Status derivation:** `src/friends/status.ts` — reads `SunState` + profile lat/lon; returns day/twilight/night labels for UI and dot color.
- **Sync points:** type shape ↔ importer validation ↔ QR JSON payload ↔ globe dot renderer.
- **Gotcha:** Manual add and canonical imports both route through `ProfilesStateController`; QR import must keep using `addImportedProfile()` — no direct `ProfilesStore` calls from UI/channel adapters (invariant I5).

## Import / export — v1

- **Unified entry:** `src/import-export/importer.ts` — `importProfile(input: Blob | string, source: ImportSource, options?)` is as-built for raw JSON/text schema validation.
- **Raw text action:** `src/import-export/import-actions.ts` — `importProfileText()` is as-built for UI/channel callers that already have profile JSON text and need to persist through `ProfilesStateController.addImportedProfile()`.
- **File import:** `src/import-export/file-import.ts` — `importProfileFile()` is as-built for local browser `File` inputs. JSON/text files import as `json`; QR image files decode with `jsqr` and import as `qr`.
- **Clipboard image import:** `src/import-export/clipboard.ts` — `importProfileClipboardImage()` is as-built for copied QR images. It reads an image Blob from `navigator.clipboard.read()`, then delegates to `file-import.ts` and the state bridge.
- **Camera scan import:** `src/import-export/camera-scan.ts` — `importProfileCameraScan()` is as-built for continuous webcam QR scanning (settle delay + throttled ImageData probes + cancel/timeout). One-shot `importProfileCameraImage()` remains available. Both persist through `file-import`/`importProfileText` and the state bridge.
- **QR export:** `src/import-export/qr-generator.ts` — payload serialization is as-built via `createProfileExportPayload()`. `src/import-export/qr-preview.ts` wraps `qr-code-styling`, embeds that payload with high error correction, uses `myProfile.avatarIcon` or a default center icon, and exposes preview/download helpers.
- **Persistence bridge:** successful imports are persisted by `ProfilesStateController.addImportedProfile(profile)`, which delegates to `ProfilesStore.upsertImported()`.
- **Channel adapters:** file, clipboard, and camera adapters are as-built; thin adapters produce `Blob`/`string`, delegate to `file-import.ts`, `importer.ts`, or `import-actions.ts`, then call the state bridge.
- **Sun↔globe?** N/A — importer and adapters must not touch `GlobeScene` directly; state snapshots already refresh globe dots.
- **Sync points:** QR payload schema ↔ `types.ts` ↔ exporter validation ↔ importer validation/hash algorithm ↔ store bridge; record `source` + `importedAt` on every import path.
- **Gotcha:** Exporter emits only `MyProfile` fields plus `exportedAt`; importer ignores spoofed `id/source/importedAt` from payloads and derives provenance from the caller. Keep that boundary when adding QR decode or store writes.

## UI surfaces — v1

- **Panels / modals:** `src/ui/ProfilePanel.ts` is as-built for My Profile/manual friend forms, compact QR preview/download controls, raw JSON import, local file import, clipboard image import, continuous camera QR scan with live preview/status/cancel, and a Settings section (auto-rotate, speed, always-on-top, privacy note); richer scan reticle chrome remains planned.
- **Empty states:** `src/ui/empty-states.ts` centralizes friends/places/QR/globe first-run copy; `#globe-empty-hint` in `index.html` shows when no imported friends.
- **Bootstrap:** `src/main.ts` mounts `ProfilePanel` + settings controller beside `GlobeScene`; keeps globe canvas lifecycle separate from panel actions.
- **State binding:** `src/state/store.ts` is the vanilla profile state bridge; `src/state/settings-controller.ts` bridges `settings.json`; UI calls controller methods, not storage or Tauri fs.
- **Settings store:** `src/settings/settings-store.ts` + `tauri-settings-storage.ts` persist app prefs; `window-prefs.ts` applies always-on-top when Tauri is available; `GlobeScene.applySettings()` consumes auto-rotate + sun cadence.
- **Sync points:** HUD `data-tauri-drag-region` (`index.html`) ↔ window drag behavior; settings ↔ `GlobeScene.applySettings()` auto-rotate + sun cadence.
- **Gotcha:** Avoid monolith `App.tsx` that imports importer + globe + store in one file — split per roadmap §9.

## Tauri / OS integration — v1

- **Window behavior:** `src-tauri/tauri.conf.json` + TS `setAlwaysOnTop` via settings; tray/minimize-on-close remain future.
- **Permissions:** `src-tauri/capabilities/default.json` — fs read/write/mkdir scopes for app-data `profiles.json` and `settings.json` are as-built; clipboard and camera import currently use browser APIs from a user click (`navigator.clipboard.read()`, `getUserMedia`), with Tauri clipboard/camera plugins still deferred unless WebView support proves insufficient.
- **Plugins:** register in `src-tauri/src/lib.rs`; expose minimal command surface — prefer TS business logic in WebView.
- **Sync points:** capability identifier ↔ Rust plugin init ↔ `@tauri-apps/api` imports in TS adapters.
- **Gotcha:** Do not put profile JSON parsing in Rust; keeps I3 module boundary clean.

## Sync providers (post-v0) — v0 stub

- **Interface (planned Phase 5+):** `SyncProvider` with `LocalOnly` + `QRManual` implementations first.
- **Extension rule:** New provider implements push/pull of canonical `ImportedProfile[]` — never bypasses `ProfilesStore`.
- **Not in v0 scope** — register seam only so cloud sync does not become a monolith retrofit.

---

## How to extend this registry

When a feature introduces a genuinely new seam (e.g. atmosphere shader pack, multi-profile circles), add a `## <Seam> — vN` section. When an existing seam's contract changes, bump its version and note what changed. Grep `docs/` before adding a section — extend an existing seam if the contract is the same.

---

## Resume in a new chat (carry-forward)

```
Extension points: docs/architecture/extension-points.md v1.16.
Seams: globe v1, sun/time v1, friends v1, import-export v1, ui v1, tauri v1, sync stub.
Rule: sun-position.ts is sole lighting authority; ProfilesStore sole writer; importProfile() sole import entry.
Phase 4 in progress: tooltips, pin selection, atmosphere, empty states, and settings persistence landed; next is README/QA pack and Windows installer.
```

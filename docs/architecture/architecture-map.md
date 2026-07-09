# Architecture Map — planette

**Version:** v3.8 · **Reflects branch/tag:** `main` (camera scan import adapter) · **Updated:** 2026-07-09
**Status:** Canonical cross-cutting architecture index. Wins for *how subsystems fit together*; v0 scope, phased roadmap, and data-model detail are owned by `docs/dev-workspace/v0-initialization-roadmap.md`.  
**Re-run:** `architecture-hardening` (full) or a named phase.

### Changelog

- `v1.0` (2026-07-08) — Initial map. Phase 0 as-built: Tauri v2 shell, `GlobeScene` hello-world sphere, module skeleton. Forward-looking sections marked *planned*.
- `v1.1` (2026-07-08) — Phase 1 sun/time authority landed: `src/time/sun-position.ts` now provides pure `SunState`; globe lighting is not wired yet.
- `v1.2` (2026-07-08) — `GlobeScene` now consumes `getSunState()` through `DayNightShader`; procedural terminator renders in dev.
- `v1.3` (2026-07-08) — Phase 2 friend domain/status foundation landed: shared profile types and `SunState`-driven day/night/twilight status helpers.
- `v2.0` (2026-07-08) — Phase 2 persistence boundary landed: adapter-backed `ProfilesStore` defines `load()`, `save()`, and `upsertImported()` before Tauri fs wiring.
- `v2.1` (2026-07-08) — Phase 2 durable storage wiring landed: `tauri-profiles-storage.ts`, fs plugin registration, and scoped app-data permissions.
- `v2.2` (2026-07-08) — Phase 2 UI/state bridge landed: `ProfilesStateController` and `ProfilePanel` edit My Profile and manually add friends through `ProfilesStore`.
- `v2.3` (2026-07-08) — Phase 2 friend-dot renderer landed: imported profiles now flow from `ProfilesStateController` into additive status-colored globe markers.
- `v2.4` (2026-07-08) — Friend-dot anchoring bug fixed: dot group is parented to the rotating globe mesh so markers move with longitude/latitude.
- `v3.0` (2026-07-08) — Phase 3 import primitive added: `src/import-export/importer.ts` validates raw JSON/text payloads into canonical `ImportedProfile` records with stable content ids.
- `v3.1` (2026-07-08) — Importer-to-store bridge landed: `ProfilesStateController.addImportedProfile()` routes canonical import results through the existing store writer.
- `v3.2` (2026-07-08) — QR payload generator contract landed: `src/import-export/qr-generator.ts` serializes validated `MyProfile` payloads that round-trip through `importProfile()`.
- `v3.3` (2026-07-08) — Globe drag rotation bug fixed: `src/globe/globe-drag-controls.ts` now applies pointer drags to the same globe root used by auto-rotation and friend-dot anchoring.
- `v3.4` (2026-07-08) — QR image export preview landed: `src/import-export/qr-preview.ts` wraps `qr-code-styling`, and `ProfilePanel` can preview/download SVG/PNG QR artifacts.
- `v3.5` (2026-07-08) — Raw JSON import UI landed: `src/import-export/import-actions.ts` and `ProfilePanel` route pasted profile JSON through `importProfile()` and `ProfilesStateController.addImportedProfile()`.
- `v3.6` (2026-07-09) — File import channel landed: `src/import-export/file-import.ts` reads JSON/text files and decodes QR image files with `jsqr` before handing off to the existing importer/state bridge.
- `v3.7` (2026-07-09) — Clipboard image import landed: `src/import-export/clipboard.ts` reads a copied QR image through the browser clipboard API and delegates to the existing QR decode/import/state path.
- `v3.8` (2026-07-09) — Camera scan import landed: `src/import-export/camera-scan.ts` captures a webcam frame via `getUserMedia` and delegates to the existing QR decode/import/state path.

> Bump MINOR for additive refreshes; MAJOR when an execution layer, persistence class, or import primitive is added or removed.

---

## 1. What the product is

A **Tauri v2** desktop widget (Windows primary) showing a small, frameless 3D globe with a real-time day/night terminator. Users share approximate location profiles via stylized QR codes and see friends as dots on the globe with day/night/twilight status — **local-first, no accounts**.

3-phase *user* mental model (distinct from architecture-hardening phases):

**Glance → Share → Import** — run the widget, see global illumination, export your profile as QR, import others' profiles so their dots appear.

**Current as-built (Phase 3 channel adapters complete):** Runnable widget window with a procedural day/night shader (`src/globe/DayNightShader.ts`) driven by the pure sun/time authority (`src/time/sun-position.ts`) and pointer drag rotation (`src/globe/globe-drag-controls.ts`). Shared friend/profile types, status helpers, `ProfilesStore`, Tauri app-data `profiles.json` wiring, a vanilla profile/import state bridge, a compact profile/manual friend/QR export/raw JSON import/file/clipboard/camera import panel, additive status-colored globe friend dots, the raw JSON/text `importProfile()` schema gate, `ProfilesStateController.addImportedProfile()`, the pure `createProfileExportPayload()` QR payload generator, styled QR preview/download via `qr-code-styling`, `importProfileText()`, file/text + QR image import via `file-import.ts`/`jsqr`, clipboard QR image import via `clipboard.ts`, and camera QR scan via `camera-scan.ts` now exist. Tray and Phase 4 polish remain **not yet implemented**.

---

## 2. Execution layers

Unlike a multi-CSP browser extension, planette has **two runtime layers** plus two external boundaries. A fix in Rust does not automatically apply to the WebView (and vice versa); persistence and OS APIs cross the Tauri IPC seam.

| Layer | Runtime | Responsibility | Key entry |
|-------|---------|----------------|-----------|
| **WebView (frontend)** | Vite + TypeScript in Tauri window | Globe render, UI, sun calc, import/export logic, state | `src/main.ts`, `index.html` |
| **Rust shell** | Tauri v2 host | Window config, fs plugin host, future clipboard/tray/camera permissions | `src-tauri/src/lib.rs`, `tauri.conf.json` |
| **Local app data** | OS filesystem via Tauri fs plugin | `profiles.json` persistence | `src/friends/profiles-store.ts` + `src/friends/tauri-profiles-storage.ts` |
| **Peer artifacts** | Out-of-process (QR PNG, JSON text, clipboard) | Profile sharing primitive; no live sync in v0 | `src/import-export/*` |

**Capability boundary:** permissions live in `src-tauri/capabilities/default.json`. Phase 2 grants app-data `profiles.json` fs read/write/mkdir scope. Clipboard permissions remain staged for Phase 3 per roadmap.

**Window config source of truth:** `src-tauri/tauri.conf.json` — 320×320 frameless widget (`decorations: false`), resizable, `alwaysOnTop` toggle-ready.

---

## 3. Diagrams

### 3.1 Context map

*Verified against:* `tauri.conf.json`, `src-tauri/capabilities/default.json`, `src/main.ts`.

```mermaid
flowchart TD
    subgraph WebView["WebView — src/"]
        Main[main.ts bootstrap]
        Globe[globe/GlobeScene]
        Controls[globe/globe-drag-controls]
        Shader[globe/DayNightShader]
        Time[time/sun-position]
        Friends[friends/types + status]
        Store[friends/profiles-store]
        TauriStore[friends/tauri-profiles-storage]
        Dots[globe/friend-dots]
        Import[import-export/importer + import-actions + file-import + clipboard + camera-scan + qr-generator + qr-preview — all channel adapters as-built]
        UI[ui/ProfilePanel]
        State[state/store]
        Main --> Globe
        Main --> UI
        Main --> State
        Main --> TauriStore
        Globe --> Controls
        Time --> Globe
        Globe --> Shader
        Time --> Friends
        TauriStore --> Store
        Store --> State
        State --> UI
        Store --> Friends
        Friends --> Dots
        State --> Dots
        Dots --> Globe
        Import --> Friends
        Import --> State
    end

    subgraph Rust["Rust shell — src-tauri/"]
        Lib[lib.rs + plugins]
        Cap[capabilities/default.json]
    end

    subgraph OS["OS / peer"]
        FS[(app data dir / profiles.json)]
        Clip[clipboard]
        Cam[camera / webcam]
        QR[QR PNG / JSON files]
    end

    WebView <-->|Tauri IPC — fs, clipboard, window| Rust
    Rust --> FS
    Rust --> Clip
    Rust --> Cam
    QR -->|scan / paste / file| Import
    Import -->|export| QR
```

### 3.2 Data flow (profile → globe dot)

*Phase 2 manual path, Phase 3 importer-to-store bridge, and QR payload generator contract are as-built. Verified module map in* `docs/dev-workspace/v0-initialization-roadmap.md` §9.

```mermaid
flowchart LR
    Edit[My Profile editor] --> Store[ProfilesStore.write]
    Store --> JSON[(profiles.json)]

    Export[qr-generator — payload contract as-built] --> Raw[Compact JSON payload]
    Raw --> QR[qr-preview — styled SVG/PNG artifact as-built]

    QR --> Imp[importer.importProfile]
    Paste[raw JSON paste UI] --> Action[import-actions.importProfileText]
    File[JSON/text file or QR image file] --> FileImport[file-import adapter]
    Clip[clipboard QR image] --> ClipboardImport[clipboard adapter]
    Cam[camera QR frame] --> CameraImport[camera-scan adapter]
    Action --> Imp
    FileImport --> Imp
    ClipboardImport --> FileImport
    CameraImport --> FileImport
    Imp --> Canon[Canonical ImportedProfile]
    Canon --> StateBridge[ProfilesStateController.addImportedProfile]
    StateBridge --> Store

    JSON --> Read[ProfilesStore.read]
    Read --> Dots[friend-dots renderer — as-built]
    Sun[sun-position.ts] --> Light[DayNightShader / lighting]
    Sun --> Status[status.ts day/night/twilight]
    Light --> Globe[GlobeScene]
    Status --> Dots
    Dots --> Globe
```

### 3.3 State machine — import deduplication

*Schema validation + content id are as-built in `importer.ts`; text UI action is as-built in `import-actions.ts`; file/text + QR image file import is as-built in `file-import.ts`; clipboard image import is as-built in `clipboard.ts`; camera scan import is as-built in `camera-scan.ts`; append/replace persistence is as-built through `ProfilesStateController.addImportedProfile()` and `ProfilesStore.upsertImported()`. QR export preview is as-built.*

```mermaid
stateDiagram-v2
    [*] --> ParseInput
    ParseInput --> DecodeQR: image file
    ParseInput --> ParseJSON: text / JSON file
    DecodeQR --> ValidateSchema
    ParseJSON --> ValidateSchema
    ValidateSchema --> HashContent: valid MyProfile shape
    ValidateSchema --> RejectInvalid: schema fail
    HashContent --> TextAction: raw JSON UI
    TextAction --> StateBridge: importProfileText
    HashContent --> FileAction: file-import
    FileAction --> StateBridge: file/text or QR image
    HashContent --> StateBridge: clipboard adapter
    HashContent --> StateBridge: camera adapter
    StateBridge --> CheckDuplicate
    CheckDuplicate --> SkipExisting: id already in imported[]
    CheckDuplicate --> AppendProfile: new id
    AppendProfile --> PersistJSON
    PersistJSON --> NotifyGlobe
    NotifyGlobe --> [*]
    SkipExisting --> [*]
    RejectInvalid --> [*]
```

### 3.4 Sequence — clipboard image import (as-built)

```mermaid
sequenceDiagram
    participant User
    participant UI as ui/ProfilePanel
    participant Clip as import-export/clipboard
    participant File as import-export/file-import
    participant Imp as import-export/importer
    participant State as state/ProfilesStateController
    participant Store as friends/profiles-store
    participant Globe as globe/friend-dots

    User->>UI: Click Import clipboard image
    UI->>Clip: importProfileClipboardImage(controller)
    Clip->>Clip: navigator.clipboard.read()
    Clip->>File: importProfileFile(controller, image Blob)
    File->>File: jsqr decode image → JSON text
    File->>Imp: importProfile(text, source='qr')
    Imp->>Imp: parse JSON → validate schema → hash id
    Imp-->>File: ImportedProfile
    File->>State: addImportedProfile(profile)
    State->>Store: upsertImported(profile)
    Store->>Store: write profiles.json via Tauri fs
    State-->>Globe: emit profilesChanged
    Globe->>Globe: rebuild dot meshes + status
```

---

## 4. First-class concerns (the spine)

Every architecture refresh keeps a current section on each. Canonical detail lives in the roadmap; this map is the cross-cutting index.

### 4.1 Sun calc ↔ globe lighting boundary

- **Current state (Phase 1 lighting landed):** `src/time/sun-position.ts` returns `SunState`; `GlobeScene.ts` calls `getSunState()` and refreshes `DayNightShader`'s `uSunDirection` uniform. Static placeholder lights have been removed.
- **Target invariant:** *The sun-position module is the sole authority for subsolar direction; globe lighting and friend status both derive from the same sun vector at the same timestamp.* — enforced for globe lighting by `src/time/sun-position.ts`, `src/globe/DayNightShader.ts`, and `src/globe/GlobeScene.ts`; enforced for friend status by `src/friends/status.ts`.
- **Known fidelity gaps (accepted for v0):** Glance-level accuracy is sufficient (roadmap §10); no sub-minute precision required. Shader may approximate twilight band vs discrete status enum.

### 4.2 Visual composition

- **Layers (bottom → top):** globe base mesh (day/night textures + shader) → atmosphere/clouds *(Phase 4, optional)* → friend dots/sprites + labels → HUD overlay (`index.html` `#hud`).
- **Invariant:** *Friend dots are additive overlays anchored in globe-local coordinates; they never drive or replace globe lighting.* — `globe/friend-dots.ts` reads `ImportedProfile[]` + `SunState` and builds marker meshes; `GlobeScene` parents the dot group to the rotating globe mesh; `globe-drag-controls.ts` rotates that same root; lighting still reads the sun module only (roadmap invariant I4).
- **Phase 2/3 as-built:** Single `SphereGeometry` mesh with procedural day/night shader, twilight band, subtle guide lines, pointer drag rotation, and small additive friend-dot meshes. No textures, atmosphere mesh, hover labels, or tooltip system yet.

### 4.3 Import/export contracts

- **Registry:** `src/import-export/importer.ts` is as-built for the schema gate: `importProfile(input, source, options)` parses raw JSON strings and text-like `Blob` inputs into canonical `ImportedProfile` records. `src/import-export/import-actions.ts` is as-built for pasted raw JSON UI persistence through the state bridge. `src/import-export/file-import.ts` is as-built for JSON/text files and QR image files; QR image decoding uses `jsqr` in the WebView. `src/import-export/clipboard.ts` is as-built for clipboard QR images through `navigator.clipboard.read()` plus the existing file/import state path. `src/import-export/camera-scan.ts` is as-built for webcam QR frames through `getUserMedia` / `startCameraPreview()` plus the existing file/import state path. `src/import-export/qr-generator.ts` is as-built for compact `MyProfile` export payload serialization. `src/import-export/qr-preview.ts` is as-built for styled QR preview/download artifacts using `qr-code-styling`.
- **Canonical payload:** `MyProfile` / `ImportedProfile` interfaces in `src/friends/types.ts` (roadmap §4) are now as-built.
- **Invariant:** *Every export payload and import path (QR image, file, clipboard, camera, raw JSON, manual form) normalizes through the same profile schema before persistence.* — invariant I5; currently enforced for raw JSON/text by `src/import-export/importer.ts`, for pasted JSON UI by `src/import-export/import-actions.ts`, for file/text + QR image file import by `src/import-export/file-import.ts`, for clipboard QR image import by `src/import-export/clipboard.ts`, for camera QR scan by `src/import-export/camera-scan.ts`, for export JSON by `src/import-export/qr-generator.ts`, for styled export artifacts by `src/import-export/qr-preview.ts`, then persisted through `ProfilesStateController.addImportedProfile()`.
- **Known gap:** Continuous-scan camera preview UI is optional polish; importer/generator/preview/actions/file/clipboard/camera adapters do not touch Tauri fs or `GlobeScene`.

### 4.4 State ownership

| Datum | Holder | Writer | Reader(s) | Status |
|-------|--------|--------|-----------|--------|
| `myProfile` | `profiles.json` in Tauri app data | `ProfilesStateController` → `ProfilesStore` through `tauri-profiles-storage.ts` | UI editor, QR export | Profile editor + QR export preview as-built |
| `imported[]` | `profiles.json` in Tauri app data | Manual UI and import callers via `ProfilesStateController` | Friends list, globe dots | Manual add + globe dots + importer-to-store bridge as-built |
| App settings (window, auto-rotate) | `settings.json` | `settings/settings-store` + `state/settings-controller` | UI, `GlobeScene.applySettings`, always-on-top bridge | As-built |
| Sun vector cache | In-memory | `GlobeScene` refresh loop via `sun-position`; callers pass `SunState` to status helpers | Globe shader and friend status | **As-built** |
| Debug handle | `window.__planetteGlobe` | `main.ts` | DevTools only | **As-built** |

- **Invariant:** *One writer per persisted datum; `ProfilesStore` is the only module that writes `profiles.json`.* — roadmap I3/I7.
- **Phase 2:** `ProfilesStore` owns profile-document reads/writes through an injected text adapter; `tauri-profiles-storage.ts` is the concrete Tauri fs adapter for app-data `profiles.json`; `state/store.ts` is the UI mutation boundary.

---

## 5. Invariants (Phase 3)

| # | Invariant | Concern | Enforced at | Confidence |
|---|-----------|---------|-------------|------------|
| I1 | Core features work offline; no backend in v0 | State | Roadmap §7; no network deps in `package.json` | **High** |
| I2 | Approximate locations only; explicit export | Import/export | Roadmap §7; UI copy *(planned)* | **Med** — UI not built |
| I3 | Globe module does not import QR or parse profiles | Composition | Module boundaries §9; `globe/` has no import-export imports | **High** — only `GlobeScene.ts` exists, clean |
| I4 | Lighting from sun calc only; dots are additive | Sun↔globe | `GlobeScene` consumes `SunState`; `friends/status.ts` and `friend-dots.ts` consume the same shape; drag controls rotate the same globe root; tests cover these seams | **High** |
| I5 | All export/import paths → canonical profile schema | Import/export | `importer.ts` schema gate + `import-actions.ts` raw JSON UI path + `file-import.ts` file/QR image path + `clipboard.ts` clipboard image path + `camera-scan.ts` camera path + `qr-generator.ts` payload contract + `qr-preview.ts` styled artifact wrapper + state/store bridge tests | **High** — raw JSON UI + file/QR image + clipboard + camera + export payload + QR preview/download + store bridge all tested |
| I6 | Small frameless widget; tray-friendly close | Rust shell | `tauri.conf.json` decorations/size; tray *(planned Phase 1)* | **Med** — window ok, tray missing |
| I7 | One directory per major concern | Modularity | `src/{globe,time,friends,import-export,ui,state}/` skeleton | **High** |

---

## 6. Money-path traces (Phase 2)

### Trace A — Phase 0 as-built: launch widget

1. `npm run tauri dev` → Vite serves `index.html` at `:1420` (`tauri.conf.json` `devUrl`).
2. `main.ts` on `DOMContentLoaded` finds `#globe-canvas`, constructs `GlobeScene`.
3. `GlobeScene` creates WebGL renderer, sphere mesh, starts `requestAnimationFrame` loop.
4. User drags the canvas → `globe-drag-controls.ts` applies pointer deltas to the globe root rotation.
5. User resizes window → `handleResize()` updates camera aspect + renderer size.
6. `beforeunload` → `globe.dispose()` cleans GPU resources and drag listeners.

*Map prediction:* **Matches code.** No persistence or Tauri commands on this path yet; drag control coverage lives in `npm run test:globe`.

### Trace B — Target v0: QR round-trip (planned, Phase 3)

1. User edits My Profile in UI → `ProfilesStore` writes `profiles.json`.
2. Export → `qr-generator` emits compact JSON payload; `qr-preview` embeds it with a center icon → SVG/PNG download.
3. Peer shares QR image → user copies image → `clipboard.ts` reads the first image Blob.
4. `file-import.ts` decodes the QR image, `importer.ts` validates schema and hashes `id`, then the adapter calls `ProfilesStateController.addImportedProfile()`.
5. State/store append or replace in `imported[]`, then emit a snapshot change → `friend-dots.ts` places meshes at lat/lon.
6. `status.ts` computes day/night from shared `sun-position` output → dot color/label.
7. `GlobeScene` render loop draws globe + dots; HUD tooltip on hover.

*Map prediction:* **Verifiable for core channels** — `friends/types.ts`, `friends/status.ts`, `ProfilesStore`, `friend-dots.ts`, raw JSON/text importer schema gate, raw JSON import UI action, file/text + QR image file adapter, clipboard image adapter, camera scan adapter, QR payload generator, QR preview/download wrapper, and importer-to-store bridge exist. Hover tooltips remain Phase 4.

### Trace C — Phase 1 as-built: sun-driven globe lighting

1. `main.ts` constructs `GlobeScene` for `#globe-canvas`.
2. `GlobeScene` calls `getSunState(clock())` from `src/time/sun-position.ts`.
3. `createDayNightMaterial()` maps `SunState.direction` into shader uniform `uSunDirection`.
4. The render loop calls `refreshSunState()` and `updateDayNightMaterial()` on a one-second cadence.
5. `DayNightShader` renders daylight, night, and a twilight terminator from that uniform.

*Map prediction:* **Matches code.** Verified by `npm run test:globe`, local browser screenshot, and short `npm run tauri dev` smoke.

### Trace D — Phase 2 as-built: friend location status

1. A caller obtains `SunState` from `src/time/sun-position.ts`.
2. `getLocationSunStatus(location, sunState)` converts lat/lon to the same unit-vector coordinate frame as the globe.
3. Status derives from solar altitude: day above civil-twilight threshold, night below it, twilight in between.
4. `getProfileSunStatuses(profile, sunState)` maps every saved or imported profile location to a labeled status.

*Map prediction:* **Matches code.** Verified by `npm run test:friends`.

### Trace E — Phase 2 as-built: profile document store

1. A caller constructs `ProfilesStore` with a `ProfilesStorageAdapter`.
2. `load()` reads adapter text; missing or empty content returns an empty `{ myProfile, imported }` document.
3. `save(document)` validates and writes pretty JSON with a trailing newline.
4. `upsertImported(profile)` loads current state, replaces an imported profile with the same `id` or appends a new one, then persists through `save()`.
5. Malformed JSON throws an error naming `profiles.json`; the store does not silently overwrite corrupted data.

*Map prediction:* **Matches code.** Verified by `npm run test:profiles`.

### Trace F — Phase 2 as-built: Tauri app-data persistence

1. UI/state code will call `createTauriProfilesStore()` from `src/friends/tauri-profiles-storage.ts`.
2. That factory wraps `ProfilesStore` with an adapter backed by `@tauri-apps/plugin-fs`.
3. Reads call `readTextFile('profiles.json', { baseDir: BaseDirectory.AppData })`; missing files return `null` so `ProfilesStore.load()` produces the empty document.
4. Writes call `mkdir('', { baseDir: BaseDirectory.AppData, recursive: true })` before `writeTextFile('profiles.json', value, { baseDir: BaseDirectory.AppData })`.
5. Rust hosts the fs plugin via `tauri_plugin_fs::init()` and the default capability scopes access to app-data `profiles.json`.

*Map prediction:* **Matches code.** Verified by `npm run test:profiles-fs` and `cargo check`.

### Trace G — Phase 2 as-built: profile editor/manual friend write-through

1. `main.ts` creates `ProfilesStateController(createTauriProfilesStore())`.
2. `ui/ProfilePanel.ts` mounts My Profile and manual friend forms.
3. Profile save and location add call `saveMyProfile()` / `addMyLocation()` on the state controller.
4. Manual friend add calls `addManualFriend()`, which creates a source=`manual` `ImportedProfile` and persists through `ProfilesStore.upsertImported()`.
5. The state controller emits snapshots back to the panel; no UI code reads or writes Tauri fs directly.

*Map prediction:* **Matches code.** Verified by `npm run test:state` and `npm run build`.

### Trace H — Phase 2 as-built: persisted imported friends → globe dots

1. `main.ts` constructs one `ProfilesStateController(createTauriProfilesStore())`.
2. `main.ts` subscribes the globe to state snapshots and calls `globe.setImportedProfiles(snapshot.document.imported)`.
3. `ProfilePanel` triggers `controller.load()`; persisted `profiles.json.imported[]` flows into the same snapshot stream.
4. `GlobeScene` stores a cloned imported-profile list, then calls `buildFriendDotMarkers(imported, currentSunState)`.
5. `friend-dots.ts` derives each marker position from lat/lon and each color from `friends/status.ts` using the shared `SunState`.
6. `syncFriendDotsGroup()` replaces stale dot meshes and disposes old geometry/materials.
7. `createFriendDotsGroup(this.globe)` keeps the dot group under the rotating globe mesh so marker world positions move with auto-rotation.

*Map prediction:* **Matches code.** Verified by `npm run test:dots`, `npm run test:globe`, `npm run test:friends`, `npm run test:state`, `npm run build`, and local Chrome scene/screenshot smokes.

### Trace I — Phase 3 as-built: raw JSON profile → canonical imported profile

1. A caller provides raw JSON text or a text-like `Blob` plus an `ImportSource`.
2. `importProfile(input, source, { now })` parses the JSON and validates the shared `MyProfile` shape.
3. The importer trims string fields, requires at least one valid location, rejects malformed JSON/coordinates/partial payloads with `ProfileImportError`, and ignores spoofed `id/source/importedAt` fields.
4. The importer derives a deterministic `profile-...` id from canonical profile content, independent of JSON property order, source channel, or import timestamp.
5. The returned `ImportedProfile` is ready for `ProfilesStateController.addImportedProfile()`; no persistence or globe rendering happens inside the importer.

*Map prediction:* **Matches code.** Verified by `npm run test:importer`.

### Trace J — Phase 3 as-built: imported profile → persisted profile + globe subscription

1. A caller obtains an `ImportedProfile`, typically from `importProfile()`.
2. The caller invokes `ProfilesStateController.addImportedProfile(profile)`.
3. The controller sets `saving`, delegates to `ProfilesStore.upsertImported(profile)`, then stores the returned document and emits `ready`.
4. `ProfilesStore.upsertImported()` appends new ids or replaces same-id profiles, preserving the single writer for `profiles.json`.
5. Existing `main.ts` snapshot subscribers receive the updated `imported[]`, so globe dots continue to refresh through the already-built state subscription path.

*Map prediction:* **Matches code.** Verified by `npm run test:state`.

### Trace K — Phase 3 as-built: My Profile → QR JSON payload → importer

1. A caller provides a `MyProfile` to `createProfileExportPayload(profile, { now })`.
2. The generator trims string fields, validates coordinates and non-empty locations, stamps a fresh `exportedAt`, and serializes compact single-line JSON.
3. The payload contains only exportable `MyProfile` fields; import-only fields such as `id`, `source`, and `importedAt` are not emitted.
4. `importProfile(payload, 'qr', { now })` accepts the generated payload, adds import provenance, and returns a canonical `ImportedProfile`.
5. The result is ready for `ProfilesStateController.addImportedProfile()`; QR image preview and channel adapters remain outside this payload contract.

*Map prediction:* **Matches code.** Verified by `npm run test:qr`.

### Trace L — Phase 3 as-built: My Profile → styled QR preview/download

1. `ProfilePanel` reads the current saved `myProfile` from `ProfilesStateController`.
2. The Share QR action calls `renderProfileQrCode(container, profile)`.
3. `qr-preview.ts` calls `createProfileExportPayload()` for the canonical compact JSON payload.
4. `qr-preview.ts` creates a styled `qr-code-styling` SVG QR with high error correction and a center icon, using `avatarIcon` when present or a default embedded planette mark.
5. `ProfilePanel` keeps the preview in the panel and can call `downloadProfileQrCode()` for SVG or PNG exports.

*Map prediction:* **Matches code.** Verified by `npm run test:qr`, `npm run test:state`, and `npm run build`.

### Trace M — Phase 3 as-built: raw JSON paste → persisted friend

1. `ProfilePanel` accepts raw profile JSON in the Import JSON textarea.
2. Submit calls `importProfileText(controller, text)` from `src/import-export/import-actions.ts`.
3. `importProfileText()` delegates parsing and schema validation to `importProfile(text, 'paste')`.
4. The resulting canonical `ImportedProfile` is persisted through `ProfilesStateController.addImportedProfile()`.
5. Existing state subscribers receive the updated `imported[]`, so globe dots refresh without importer or UI code touching `GlobeScene` or Tauri fs directly.

*Map prediction:* **Matches code.** Verified by `npm run test:importer`, `npm run test:state`, and `npm run build`.

### Trace N — Phase 3 as-built: file import → persisted friend

1. `ProfilePanel` accepts a browser `File` from the Import JSON file picker.
2. Submit calls `importProfileFile(controller, file)` from `src/import-export/file-import.ts`.
3. JSON/text files read directly as profile JSON with `source='json'`.
4. QR image files decode in the WebView with `jsqr`, producing profile JSON with `source='qr'`.
5. The adapter calls `importProfileText()`, which delegates validation to `importProfile()` and persistence to `ProfilesStateController.addImportedProfile()`.
6. Existing state subscribers receive the updated `imported[]`, so dots refresh through the same path as manual, paste, and importer tests.

*Map prediction:* **Matches code.** Verified by `npm run test:importer`, `npm run test:state`, `npm run test:qr`, and `npm run build`.

### Trace O — Phase 3 as-built: clipboard QR image → persisted friend

1. `ProfilePanel` exposes an `Import clipboard image` button.
2. Click calls `importProfileClipboardImage(controller)` from `src/import-export/clipboard.ts`.
3. The adapter reads the first clipboard item image with `navigator.clipboard.read()`.
4. The image Blob flows into `importProfileFile()`, so QR decoding still uses `jsqr` and imports with `source='qr'`.
5. The decoded profile JSON normalizes through `importProfile()` and persists through `ProfilesStateController.addImportedProfile()`.
6. Existing state subscribers receive the updated `imported[]`, so dots refresh through the same path as manual, paste, file, and QR image file imports.

*Map prediction:* **Matches code.** Verified by `npm run test:importer`, `npm run test:state`, and `npm run test:qr`.

### Trace P — Phase 3 as-built: camera QR frame → persisted friend

1. `ProfilePanel` exposes a `Scan camera QR` button.
2. Click calls `importProfileCameraImage(controller)` from `src/import-export/camera-scan.ts`.
3. The adapter opens a one-shot `getUserMedia` preview session, captures a PNG frame, and stops camera tracks.
4. The frame Blob flows into `importProfileFile()`, so QR decoding still uses `jsqr` and imports with `source='qr'`.
5. The decoded profile JSON normalizes through `importProfile()` and persists through `ProfilesStateController.addImportedProfile()`.
6. Existing state subscribers receive the updated `imported[]`, so dots refresh through the same path as manual, paste, file, and clipboard imports.

*Map prediction:* **Matches code.** Verified by `npm run test:importer` (injected frame reader), `npm run test:state`, and `npm run test:qr`.

---

## 7. Confidence ledger (Phase 3)

| Subsystem | Confidence | Evidence / why |
|-----------|------------|----------------|
| Tauri window shell | **High** | `tauri.conf.json`, `capabilities/default.json`, `lib.rs` inspected; `npm run tauri dev` per TODO |
| Globe render loop | **High** | `GlobeScene.ts` complete; resize + dispose paths present |
| Globe drag controls | **High** | `globe-drag-controls.ts` handles pointer deltas, capture/release, and dispose; covered by `npm run test:globe` |
| Module skeleton | **High** | Roadmap §9 folders exist with `.gitkeep` |
| Sun calc ↔ lighting | **High** | `src/time/sun-position.ts` and `src/globe/DayNightShader.ts` are tested; `GlobeScene` now refreshes shader uniforms from `getSunState()` |
| Friends / persistence | **High** | Friend types, status helpers, `ProfilesStore`, Tauri app-data adapter, profile UI write-through, and globe dots exist with focused tests |
| Friend dot renderer | **High** | `src/globe/friend-dots.ts` has pure marker tests, including globe-root rotation anchoring, plus a visual smoke through `GlobeScene.setImportedProfiles()` |
| Import/export | **High** | Raw JSON/text `importProfile()` schema gate, raw JSON import action/UI, file/QR image adapter, clipboard image adapter, camera scan adapter, QR payload generator, QR preview/download wrapper, and state/store bridge are tested |
| State / UI layer | **Med** | `src/state/store.ts` and `src/ui/ProfilePanel.ts` exist; no settings or dot interaction yet |
| Rust IPC surface | **Med** | Only `opener` plugin; fs plugin as-built; clipboard/camera use WebView APIs; tray deferred |

**Open questions / low-confidence → ADR stubs:**

- Phase 4 packaging and tray behavior; optional continuous-scan camera UX if one-shot capture proves awkward on desktop.

**Self-critique (explicit):**

- Assumed roadmap module names match future implementation for import modules — verified against §9 only, not code.
- `tauri_app_lib` crate name is template residue (`Cargo.toml`); harmless but may confuse — not renamed in Phase 0.
- CSP is `null` in config — acceptable for local widget; revisit if loading remote textures (NASA URLs) in Phase 1.

---

## 8. Related docs

| Doc | Owns |
|-----|------|
| `docs/dev-workspace/v0-initialization-roadmap.md` | v0 scope, phased roadmap, data model, invariants I1–I7 |
| `docs/architecture/extension-points.md` | Where new features plug in |
| `docs/architecture/hardening-backlog.md` | Ranked anticipatory hardening |
| `docs/architecture/adr/` | Structural decision records |
| `README.md` | User-facing quick start |
| `TODO.md` / `claude-progress.md` | Sprint state and handoff |

---

## Resume in a new chat (carry-forward)

```
architecture-hardening resume.
Repo: planette (Tauri v2 + Vite + TS + Three.js). Branch: main. Map: v3.8.
Phase: 3 channel adapters complete — file/QR image + clipboard + camera + raw JSON + QR export exist; Phase 4 polish/packaging next.
Layers: WebView (src/) ↔ Rust shell/fs plugin (src-tauri/) ↔ app-data profiles.json ↔ QR/JSON peers.
Spine: sun↔globe | composition: globe+dots+HUD | import: unified importProfile() | state: ProfilesStore → profiles.json.
As-built: globe lighting + drag controls + src/friends/* + state/ProfilePanel/addImportedProfile/QR preview/raw JSON/file/clipboard/camera import + friend-dots + importer.ts + import-actions.ts + file-import.ts + clipboard.ts + camera-scan.ts + qr-generator.ts + qr-preview.ts.
Top open question: Phase 4 tooltips/atmosphere/settings/packaging; optional continuous-scan camera UX polish.
Read docs/architecture/architecture-map.md then docs/dev-workspace/v0-initialization-roadmap.md §7–9.
```

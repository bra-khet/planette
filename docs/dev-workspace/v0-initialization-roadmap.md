# planette v0 — Desktop Globe Buddy MVP

**Doc version:** v1.7 · **Status:** v0.0.1-alpha released — Phase 4 core alpha complete
**Date:** 2026-07-09
**Baseline:** Fresh Tauri + Vite + TypeScript scaffold  
**Tentative product name:** planette (little planet desktop buddy)  
**Owner:** bra-khet    
**Repo:** https://github.com/bra-khet/planette Initialized on GitHub (10b5615)  

**This file wins for:** v0 scope, architecture, modular structure, phased roadmap to alpha/beta MVP, tech choices, invariants, and initialization steps. It is the founding living document for the project.

**Canonical peers (when they exist):** `docs/architecture.md`, `docs/adr/`, `README.md`, `package.json`, Tauri config.

---

## Changelog

- **v1.0 (2026-07-08)** — Initial creation. Captures full conversation context: interactive illuminated globe widget, stylized QR sharing for friends' approximate locations, local-first design, modular architecture to avoid past monolithic issues, Tauri + Three.js stack, multiple import paths (QR/camera/clipboard/file), no GitHub account required for sharing, emphasis on visual "at a glance" terminator intuition, and extensibility for future social features.
- **v1.1 (2026-07-08)** — As-built status through Phase 3 QR export preview: sun-driven globe, drag controls, local profile storage/UI, friend dots, importer schema gate, importer-to-store bridge, QR payload generator, and styled QR SVG/PNG preview/download are landed; import UI/channel adapters remain pending.
- **v1.2 (2026-07-08)** — Minimal raw JSON import UI landed: pasted profile JSON now flows through `importProfile()` and `ProfilesStateController.addImportedProfile()`; QR image decoding and richer channel adapters remain pending.
- **v1.3 (2026-07-09)** — File import channel landed: `.json`/text files and QR image files import through `file-import.ts`, `jsqr`, and the existing importer/state bridge; clipboard image and camera scan adapters remain pending.
- **v1.4 (2026-07-09)** — Clipboard image import landed: `clipboard.ts` reads a copied QR image through the browser clipboard API, reuses QR decoding/importer/state persistence, and leaves camera scan as the remaining Phase 3 channel adapter.
- **v1.5 (2026-07-09)** — Camera scan import landed: `camera-scan.ts` captures a webcam frame via `getUserMedia`, reuses `file-import.ts`/`jsqr` and the importer/state bridge; Phase 3 channel adapters (file, clipboard, camera, raw JSON, QR export) are complete.
- **v1.6 (2026-07-09)** — Phase 4 polish slice: friend-dot tooltips + pin selection, atmosphere limb glow, empty-state copy, and `settings.json` persistence (auto-rotate, always-on-top, privacy note). Remaining Phase 4: installer, README/help, optional clouds, manual QA checklist.
- **v1.7 (2026-07-09)** — **v0.0.1-alpha** wrap: manual QA signed off (including always-on-top + pin-drag), Windows installer verified, README/help/privacy + release notes (`docs/releases/v0.0.1-alpha.md`). Phase 5 optional beta items remain (tray, visual polish, richer pointer UX).

---

## 1. Vision & Problem

**Core idea**: A delightful, always-visible desktop buddy — a small, frameless, optionally always-on-top 3D globe showing the real-time day/night cycle (terminator line). It lets the user instantly understand "who is likely awake or asleep" among friends scattered around the world by seeing where sunlight is falling, without wrestling with time zones.

The user has friends globally (Discord, Reddit, etc.) and hesitates to message because of time-of-day uncertainty. Visual spatial intuition ("the sun is about to sweep over Italy") is more natural than relative time math.

**v0 MVP goal**: Ship a polished, usable alpha/beta desktop app (Windows primary) that delivers the core visual + basic social sharing via stylized QR codes. Local-first, privacy-respecting, no accounts required for core sharing. Extensible modular foundation so future features (proper sync providers, richer visuals, multi-user circles) can be added without refactoring everything.

**Key experience**:
- Glance at the corner widget → instantly know the global day/night situation and where your people are in it.
- Share your own "profile" (name + approximate locations) as a beautiful stylized QR code with a personal icon in the center.
- Scan/import others' QRs (or paste image/text/file) → their locations appear as dots on your globe with simple status.
- The app feels like a living desktop companion, not a heavy application.

**Non-goals for v0**: Real-time sync, accounts/login, cloud backend (optional later), pixel-perfect realism, voice features, mobile app, multi-monitor spanning.

---

## 2. Scope — v0 MVP Definition (Alpha/Beta)

**Must ship**:
- Tauri v2 desktop app (Windows .exe installer + portable).
- Small frameless / resizable / always-on-top window containing a Three.js globe.
- Real-time day/night illumination (custom shader or directional lighting driven by current UTC sun position).
- Interactive controls: mouse drag to rotate, toggle slow auto-rotate, preset buttons (North America focus, Europe, your location, full globe).
- Local friends/profiles collection stored in app data (JSON initially).
- Manual add friend (name + lat/lon or city-level approximation).
- **Stylized QR export** of your own profile (QR contains minified JSON; center icon/logo; high scannability).
- **Multiple import paths** (unified parser):
  - Camera scan (webcam or phone via screenshot + scan).
  - Paste image from clipboard.
  - Drag & drop or file picker (QR image or raw .json).
  - Paste raw JSON text.
- Render imported friends as dots/labels on the globe.
- Simple status per friend: "Day side (likely active)", "Night side (likely sleeping)", "Twilight/transition".
- Hover/click tooltip with name + rough local time or status reason.
- Basic settings: window behavior, auto-rotate speed, update interval, privacy note.
- Clean, good-fidelity visuals (NASA-style textures + nice day/night blend). "Almost pixel art / distinctive" is future polish.
- Packaged, signed (or at least functional) installer.
- Basic documentation (README with quick start, how to share QR, privacy note).

**Success criteria for alpha/beta**:
- User can run the app, see live terminator, rotate the globe, add a couple friends manually, export QR, import via at least 2–3 methods, see dots appear with correct day/night status.
- No monolith: clear module boundaries from day 1.
- Performance acceptable as small background widget.
- Privacy-first: approximate locations only, explicit export, local storage only by default.

---

## 3. High-Level Architecture

```mermaid
flowchart TD
    subgraph Desktop [Tauri App - Widget Window]
        UI[UI Layer<br/>Tailwind or vanilla + settings panel]
        Globe[Globe Renderer<br/>Three.js + custom day/night shader]
        Sun[Sun / Time Calculator<br/>Pure TS or small lib]
        Friends[Friends Store<br/>Local JSON / future SQLite]
        ImportExport[Import/Export<br/>QR generation + unified importer]
        State[State / Events<br/>Lightweight store]
    end

    subgraph Sharing [Peer-to-peer via artifacts]
        QR[Stylized QR Code<br/>qr-code-styling + center icon]
        JSON[Raw JSON fallback]
        Clipboard[Clipboard image/text]
        File[File upload / drag-drop]
        Camera[Camera scan]
    end

    QR -->|scan / paste / file| ImportExport
    JSON --> ImportExport
    Clipboard --> ImportExport
    File --> ImportExport
    Camera --> ImportExport

    ImportExport --> Friends
    Friends --> Globe
    Sun --> Globe
    Globe --> UI
```

**Principles** (non-negotiable for v0):
- **Local-first + modular**: Everything works offline. Sync layer is pluggable (`SyncProvider` interface) — start with `LocalOnly` + `QRManual`.
- **No new cross-context work for core features**: All globe, DSP (none here), import logic lives in the main Tauri webview (Studio-page equivalent).
- **Honest data provenance**: Every imported profile records source + importedAt. Own profile is editable/exportable.
- **Visuals preserved by construction**: Friend dots are additive overlays; globe lighting is authoritative.
- **Extensibility hooks**: Clear interfaces for future `SyncProvider`, richer visual styles, timeline/trim-like editing of profiles, etc.

---

## 4. Core Data Model (v0)

**Own Profile** (exportable):
```ts
interface MyProfile {
  displayName: string;
  locations: Array<{
    name: string;      // e.g. "Home", "Parents in Oregon", "Friend in Italy"
    lat: number;
    lon: number;
    note?: string;
  }>;
  avatarIcon?: string; // base64 or path for QR center
  exportedAt?: number;
}
```

**Imported Profile** (local collection):
```ts
interface ImportedProfile extends MyProfile {
  id: string;           // content hash or uuid
  source: 'qr' | 'json' | 'manual' | 'paste';
  importedAt: number;
  lastSeen?: number;
}
```

**Local Storage** (start with single JSON file in Tauri app data dir):
- `profiles.json` containing `{ myProfile, imported: ImportedProfile[] }`
- Easy migration path to SQLite (rusqlite) later.

**Friend dot on globe**:
- Position from lat/lon.
- Visual: small colored sphere or sprite + optional label.
- Status derived live from current sun position at that lat/lon (day/night/twilight).

---

## 5. Key Technical Choices (v0)

- **Framework**: Tauri v2 (Rust backend minimal — mostly for window config, fs, clipboard, optional camera permission). Frontend: Vite + TypeScript + Three.js.
- **Globe rendering**: Three.js (or `three-globe` lib for convenience). Custom `ShaderMaterial` for day/night blend (day texture + night lights texture mixed by sun direction vector). Textures from public NASA / Solar System Scope sources.
- **Sun calculation**: `suncalc` or lightweight custom implementation (subsolar point from UTC + date). Pure function → direction vector or lat/lon.
- **QR**:
  - Generation: `qr-code-styling` (beautiful, supports center image/logo, high error correction).
  - Decoding: `html5-qrcode` (camera + image file) + `jsqr` fallback for pasted images.
- **Local storage**: Tauri `fs` API writing JSON. Unified `ProfilesStore` module.
- **State**: Lightweight (Zustand if React, or simple custom event emitter / signals). Avoid heavy frameworks initially.
- **Window**: Frameless, small default size (e.g. 320×320), resizable, always-on-top toggle, minimize to system tray with icon.
- **Update loop**: `requestAnimationFrame` or `setInterval` (every 30–60 s) to recompute sun position and friend status.
- **Styling / visuals for v0**: Clean, high-fidelity Earth. Future: shader-based stylization (limited palette, slight pixelation, illustrative).

---

## 6. Phased Implementation Roadmap (to alpha/beta)

### Phase 0 — Project Initialization & Scaffold (1–2 days)
- Initialize Tauri v2 project in `planette/` (already done at repo level).
- Set up Vite + TypeScript + Three.js hello-world globe in a widget-style window.
- Configure `tauri.conf.json`: frameless window, system tray, permissions (fs read/write to app data, optional clipboard, camera).
- Basic folder structure per modular design:
  ```
  src/
  ├── globe/
  ├── friends/
  ├── import-export/
  ├── time/
  ├── ui/
  ├── state/
  └── main.ts / App.tsx (if React)
  ```
- Add Tailwind or minimal CSS.
- Write this roadmap + `README.md` with vision + quick start.
- **Deliverable**: Runnable empty widget window with spinning Three.js sphere. `npm run tauri dev` works. Git commit + push.

### Phase 1 — Core Globe + Real-time Illumination (3–5 days)
- Implement sun position calculator (`src/time/sun-position.ts` — pure, Node-testable).
- Three.js globe: sphere + day/night textures + custom shader or lighting that updates from sun vector.
- Auto-update loop + manual refresh button.
- Basic controls: drag to rotate (OrbitControls), slow auto-rotate toggle, preset camera positions.
- Window polish: always-on-top toggle, tray icon + menu, close behavior (minimize instead of quit).
- **Deliverable**: Live day/night globe that updates in real time. Visual QA on multiple times of day. Tests for sun calc.

### Phase 2 — Friends Data Model + Local Storage + Basic UI (3–4 days)
- `FriendsStore` + `ProfilesStore` (JSON persistence via Tauri fs).
- UI: Settings panel or modal for "My Profile" (edit displayName + add locations).
- Simple list view of imported friends.
- Manual "Add friend" form (name + lat/lon).
- Render friend dots on globe (small meshes or points + optional labels).
- Basic status calculation (day/night side based on sun dot product at location).
- **Deliverable**: Can add friends manually, see dots on globe, status updates live. Local persistence survives restart.

### Phase 3 — Stylized QR Export + Unified Import (core social feature) (5–7 days)
- QR generation module using `qr-code-styling` with center icon (user avatar or globe symbol).
- Export flow: "Export my profile as QR" → preview + download PNG + copy image + copy JSON.
- Unified importer (`import-export/importer.ts`):
  - Accepts image Blob (from clipboard, file, camera) → decode QR → parse JSON.
  - Accepts raw text/JSON paste.
  - Deduplication by content hash.
  - Records `source` + `importedAt`.
- Camera scan modal (using `html5-qrcode` or equivalent).
- Clipboard image paste support (Tauri clipboard + canvas decode).
- **Deliverable**: Full round-trip — export beautiful stylized QR → import via at least 3 methods (file, clipboard image, text) → dots appear correctly. Visual QA that QR is scannable on phone.

### Phase 4 — Polish, Integration, Packaging & Alpha (4–6 days)
- Hover/click tooltips on friend dots (name + status + rough local time).
- Better visuals: atmosphere glow, optional clouds layer (simple), nice color palette for dots/status.
- Performance & widget feel: low CPU when idle, smooth rotation, small memory footprint.
- Error handling & empty states (no friends yet, no raw audio equivalent here, legacy migration none).
- Basic settings persistence.
- Build + package Windows installer (Tauri built-in).
- README + in-app help text + privacy note.
- Smoke tests / manual QA checklist.
- **Deliverable**: Polished alpha/beta app ready for user testing. "It just works" for the core loop: run → see live globe → share QR → import friends → glance at status.

### Phase 5 — Optional Beta Hardening (post-alpha feedback)
- More import methods if gaps found.
- Optional lightweight sync provider (e.g. Supabase free tier or PocketBase) behind a flag.
- Visual style iteration (toward "almost pixel art / distinctive" if desired).
- Tray icon polish, multi-monitor awareness, auto-launch option.
- Documentation site or expanded README.
- First GitHub release.

**Total estimated effort to alpha**: 3–5 weeks of focused work (part-time friendly).

---

## 7. Invariants (must hold in v0)

| # | Invariant | Enforcement |
|---|-----------|-------------|
| I1 | Local-first: core features work completely offline with no backend | All data in local JSON; QR is the sharing primitive |
| I2 | Privacy by default: approximate locations only, explicit export, no silent sharing | UI copy + data model comments |
| I3 | Modular boundaries respected: globe never knows about QR, importer never touches rendering | Clear module interfaces + tests |
| I4 | Visuals authoritative: friend dots are additive; lighting comes only from sun calc | Sun module is single source of truth |
| I5 | Multiple import paths produce identical canonical data | Unified `importProfile()` parser with tests |
| I6 | Widget behavior: small, non-intrusive, tray-friendly | Tauri window config + close handler |
| I7 | No monolith: every major concern has its own directory/file | Enforced in code review + folder structure |

---

## 8. Non-Goals (explicitly deferred)

- Real-time or automatic sync between users (QR/manual is v0).
- User accounts or login.
- Cloud backend in v0 (optional Supabase/PocketBase is Phase 5+).
- Rich visual editor for profiles or timeline trimming.
- Pixel-art or heavily stylized shader in v0 (clean high-fidelity first).
- Mobile companion app.
- Multi-take / library model (single current "session" of friends is enough).
- Worker offload of heavy work (globe is lightweight).

---

## 9. Module Map (new / primary)

```
src/
├── globe/
│   ├── GlobeScene.ts          # Three.js setup, camera, controls, animation loop
│   ├── DayNightShader.ts      # Custom material or lighting logic
│   └── friend-dots.ts         # Rendering of imported profiles as 3D points/labels
├── time/
│   └── sun-position.ts        # Pure sun direction / subsolar calculation
├── friends/
│   ├── types.ts
│   ├── profiles-store.ts      # Local JSON persistence + CRUD
│   └── status.ts              # Derive awake/sleeping from sun + lat/lon
├── import-export/
│   ├── qr-generator.ts        # qr-code-styling wrapper + center icon
│   ├── importer.ts            # Unified importProfile(Blob | string)
│   ├── clipboard.ts
│   └── camera-scan.ts
├── ui/
│   ├── App.tsx or main.ts
│   ├── GlobeView.tsx
│   ├── FriendsPanel.tsx
│   ├── Settings.tsx
│   └── QRPreviewModal.tsx
├── state/
│   └── store.ts               # Lightweight global state
└── main.ts                    # Tauri entry + window config
```

Tests live alongside or in `scripts/test-*.mjs` (Node) + Playwright/e2e later.

---

## 10. Risks & Mitigations (v0)

- **QR scannability vs beauty**: High error correction + testing on real phones. Mitigation: offer raw JSON fallback always.
- **Camera / clipboard permissions on desktop**: Tauri explicit permissions + graceful degradation (file picker always works).
- **Bundle size for widget**: Tree-shake Three.js; lazy load heavy modules. Target < 10–15 MB installer.
- **Sun calc accuracy**: Good enough for "glance" intuition is sufficient; document tolerance.
- **Performance as always-running widget**: Monitor with Chrome devtools / Tauri profiler; keep animation light when window not focused.
- **Monolith creep**: Strict module ownership + early tests. Code review checklist includes "does this touch >2 modules?"

---

## 11. Initialization Next Steps (do these first)

1. Clone / pull the GitHub repo into `planette/`.
2. Run `npm create tauri-app@latest .` (or equivalent) if not already scaffolded.
3. Copy this roadmap into `docs/dev-workspace/v0-initialization-roadmap.md` if not already present.
4. Update `README.md` with one-paragraph vision + link to this doc + "Status: v0 in progress".
5. Create initial folder structure from §9.
6. Implement Phase 0 scaffold + commit.
7. Feed relevant sections of this doc + previous conversation into your coding AI (GPT-5.5 / Codex) for Phase 1.

**Ready to start coding.**

---

**This document is the single source of truth for v0 scope and architecture.** Update the "As-built" section (or create a new changelog entry) after each phase lands. When v0 ships, promote to `v1.0` release notes and begin `v0.1` or `v1` planning in a new file or section.

Welcome to planette. Let's build a beautiful little planet that helps people stay connected across time. 🌍

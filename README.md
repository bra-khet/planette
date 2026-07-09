# planette

**Little planet desktop buddy** — a small, frameless, always-visible 3D globe widget that shows the real-time day/night cycle.

Glance at the corner of your screen and instantly understand who is likely awake or asleep among friends around the world by seeing where sunlight falls. No time-zone math required.

- Visual “at a glance” day/night terminator
- Share stylized QR codes with your approximate location profile (no accounts)
- Import friends via QR (camera / clipboard image / file / pasted JSON) — their dots appear on your globe
- Local-first, privacy-respecting, works completely offline

**v0 status:** **Alpha released** — `v0.0.1-alpha` (2026-07-09). Core loop signed off: live globe → share QR → import friends → glance status.

| Doc | Link |
|-----|------|
| **Release notes** | [docs/releases/v0.0.1-alpha.md](docs/releases/v0.0.1-alpha.md) |
| Manual QA (signed off) | [docs/manual-qa-checklist.md](docs/manual-qa-checklist.md) |
| Roadmap / architecture | [docs/dev-workspace/v0-initialization-roadmap.md](docs/dev-workspace/v0-initialization-roadmap.md) |

---

## Quick start

**Requirements:** Node.js 18+, Rust / Cargo (for Tauri), Windows build tools if you package installers.

```bash
npm install
npm run tauri dev
```

A small frameless window should open with a spinning day/night globe. Drag to rotate; use the profiles panel on the side for friends and settings.

### Useful commands

| Command | Purpose |
|---------|---------|
| `npm run tauri dev` | Run desktop app (needs Cargo in PATH) |
| `npm run build` | Typecheck + Vite production build |
| `npm run test:sun` / `test:globe` / `test:friends` / … | Focused pure-TS suites |
| `npm run test:settings` | Settings store, adapter, empty states |
| `npm run tauri build` | Windows installer / package (Phase 4) |

---

## How to use (short help)

### Globe
- **Drag** the globe to look around.
- **Auto-rotate** can be toggled in Settings (speed: slow / normal / fast).
- Friend dots show approximate locations with day / twilight / night coloring.
- **Hover** a dot for name, status, and rough local time.
- **Click** a dot to pin the tooltip and pause idle rotation; click the same pin (or empty space) to unpin; click another pin to switch while staying paused.

### My profile
1. Set a **display name**.
2. Add at least one **approximate place** (name + lat/lon). City-level is enough.
3. **Preview QR**, then **Copy** (clipboard image), or download **SVG** / **PNG** to share.
   - Clipboard import expects a **QR image** on the system clipboard — use the **Copy** button (or right-click the QR preview). The WebView’s OS right-click menu over the globe/panel is not reliable for this.

### Add friends
- **Manual friend:** name + lat/lon (+ optional place label).
- **Import JSON:** paste a planette profile JSON payload.
- **Import file:** `.json` / `.txt` or a QR image (PNG/JPEG/WebP/SVG).
- **Import clipboard image:** copy a QR image, then import.
- **Scan camera QR:** point a webcam at a phone QR; continuous scan with cancel.

On first run with no friends, the panel and a small globe hint explain what to do next.

### Settings
- **Auto-rotate globe** on/off  
- **Rotation speed**  
- **Always on top** (desktop shell)  
- Short **privacy note** in the panel  

Prefs live in local app-data `settings.json`. If the file is missing, planette creates defaults automatically.

---

## Privacy

planette is **local-first**:

- Profiles and settings are stored only on your machine (`profiles.json`, `settings.json` under the app’s app-data directory).
- There is **no account**, **no cloud backend**, and **no automatic network sync** in v0.
- Locations are meant to be **approximate** (city-level). Prefer coarse coordinates, not street addresses.
- Nothing is shared until **you** export a QR or JSON and hand it to someone else.
- Camera and clipboard access happen only when you click those import actions.

If you delete the app-data files, you wipe local friends/prefs (the app will recreate empty defaults on next run).

---

## Data on disk (Windows)

Typical Tauri app-data paths (exact folder name follows the bundle identifier):

- `profiles.json` — your profile + imported friends  
- `settings.json` — auto-rotate, always-on-top, etc.  

Missing `settings.json` is created with defaults on first load; you should not need to create it by hand.

---

## Non-goals for v0

Real-time sync, accounts, cloud, mobile companion, heavy stylization, tray polish (later).

---

## Project docs

| Doc | Role |
|-----|------|
| [TODO.md](TODO.md) | Sprint status and phase checklist |
| [claude-progress.md](claude-progress.md) | Session handoff notes |
| [docs/dev-workspace/v0-initialization-roadmap.md](docs/dev-workspace/v0-initialization-roadmap.md) | Product/architecture roadmap |
| [docs/architecture/](docs/architecture/) | Architecture map, ADRs, hardening backlog |
| [docs/manual-qa-checklist.md](docs/manual-qa-checklist.md) | Alpha manual QA |

---

Built with **Tauri v2 + Vite + TypeScript + Three.js**.  
Primary target: **Windows** desktop widget.

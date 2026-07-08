# planette

**Little planet desktop buddy** — a small, frameless, always-visible 3D globe widget that shows the real-time day/night cycle.

Glance at the corner of your screen and instantly understand who is likely awake or asleep among friends around the world by seeing where sunlight falls. No time-zone math required.

- Visual "at a glance" terminator intuition
- Share stylized QR codes containing your approximate location profile (no accounts)
- Import friends via QR (camera / paste / file / text) — their dots appear on your globe
- Local-first, privacy-respecting, works completely offline

**v0 status:** In progress (Phase 0 scaffold complete — spinning globe widget live).

See the full v0 roadmap, architecture, and phased plan:  
[docs/dev-workspace/v0-initialization-roadmap.md](docs/dev-workspace/v0-initialization-roadmap.md)

## Quick start

```bash
npm install
npm run tauri dev
```

Resize the window, watch the globe spin. Future phases add live sun lighting, friend dots, QR import/export, etc.

**Primary target:** Windows (portable + installer). Small memory/CPU footprint as a desktop companion.

## Non-goals for v0
Real-time sync, accounts, cloud, mobile app, pixel-art shader polish.

---

Built with Tauri v2 + Vite + TypeScript + Three.js.

See `TODO.md` and the roadmap for current sprint and full checklist.


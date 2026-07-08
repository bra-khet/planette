<!--
  TEMPLATE — copy to docs/architecture/architecture-map.md on first Phase 1 run.
  Then fill placeholders, embed current diagrams (see skill diagram-cookbook),
  and DELETE this comment. Thereafter, UPDATE this file in place and bump the
  version — never create architecture-map-v2.md.
-->

# Architecture Map — planette

**Version:** v1.0 · **Reflects branch/tag:** `<branch-or-tag>` · **Updated:** `<YYYY-MM-DD>`
**Status:** Canonical cross-cutting architecture index. Wins for *how subsystems
fit together*; v0 scope and data model are owned by
`docs/dev-workspace/v0-initialization-roadmap.md`.
**Re-run:** `architecture-hardening` (full) or a named phase.

### Changelog
- `v1.0` (`<YYYY-MM-DD>`) — initial map.

> Bump MINOR for additive refreshes; MAJOR when an execution layer, persistence
> class, or import primitive is added/removed. Keep newest entry on top.

---

## 1. Execution layers

<!-- Confirm against tauri.conf.json, capabilities/default.json, lib.rs. See repo-map.md. -->

| Layer | Runtime | Responsibility | Entry |
|-------|---------|----------------|-------|
| WebView | Vite + TS | Globe, UI, sun calc, import logic | `src/main.ts` |
| Rust shell | Tauri v2 | Window, plugins (fs/clipboard/tray) | `src-tauri/src/lib.rs` |
| App data | Filesystem | `profiles.json` | `src/friends/profiles-store.ts` |
| Peer artifacts | QR / JSON / clipboard | Sharing primitive | `src/import-export/*` |

**Boundary note:** fixes in Rust do not transfer to the WebView (and vice versa).

## 2. Diagrams

### 2.1 Context map
```mermaid
<!-- paste from diagram-cookbook §1, corrected to current code -->
```

### 2.2 Data flow (profile → globe dot)
```mermaid
<!-- diagram-cookbook §2 -->
```

### 2.3 State machine
```mermaid
<!-- diagram-cookbook §3 — pick one lifecycle -->
```

### 2.4 Import sequence
```mermaid
<!-- diagram-cookbook §4 -->
```

## 3. First-class concerns

### 3.1 Sun calc ↔ globe lighting
- **Current state:** `<one paragraph>`
- **Invariant:** `<falsifiable sentence>` — enforced/cited at `<file / roadmap §>`
- **Known fidelity gaps:** `<e.g. twilight band approximation>`

### 3.2 Visual composition
- **Layers:** globe base · atmosphere *(optional)* · friend dots · HUD
- **Compositing order:** `<bottom→top>`
- **Invariant:** `<dots additive; lighting from sun module only>` — `<ref>`

### 3.3 Import/export contracts
- **Registry:** `src/import-export/importer.ts`
- **Channels:** QR image · file · clipboard · camera · raw JSON · manual form
- **Invariant:** `<all paths → importProfile() → ImportedProfile>` — `<ref>`

### 3.4 State ownership
- **`profiles.json`:** `<myProfile + imported[]>`
- **Settings:** `<separate file or section>`
- **Ephemeral:** `<SunState cache in memory>`
- **Invariant:** `ProfilesStore` sole writer — `<ref>`

## 4. Invariants (Phase 2)

| # | Invariant | First-class concern | Enforced at | Confidence |
|---|-----------|---------------------|-------------|------------|
| 1 | `<...>` | sun↔globe | `<file>` | High/Med/Low |

## 5. Confidence ledger (Phase 2)

| Subsystem | Confidence | Evidence / why |
|-----------|-----------|----------------|
| `<...>` | `<H/M/L>` | `<...>` |

**Open questions / low-confidence:**
- `<...>` → ADR stub `<docs/architecture/adr/NNNN-*.md>`

## 6. Related docs

| Doc | Owns |
|-----|------|
| `docs/dev-workspace/v0-initialization-roadmap.md` | v0 scope, roadmap, data model, invariants |
| `docs/architecture/extension-points.md` | integration seams |
| `docs/architecture/hardening-backlog.md` | ranked hardening |
| `docs/architecture/adr/` | structural decisions |
| `claude-progress.md` | session timeline |

---

## Resume in a new chat (carry-forward)

```
architecture-hardening resume.
Repo: planette (Tauri v2 + Vite + TS + Three.js). Branch: <branch>. Map: v<X.Y>.
Layers: WebView / Rust shell / profiles.json / QR-JSON peers.
Spine: sun↔globe | composition: globe+dots+HUD | import: importProfile() | state: ProfilesStore.
First-class status: sun↔globe=<...>; composition=<...>; contracts=<...>; state=<...>.
Top open question: <...>.
Read docs/architecture/architecture-map.md then docs/dev-workspace/v0-initialization-roadmap.md §7–9.
```

# Phase playbooks — methodology & heuristics (planette)

Detailed execution guidance for each phase of `architecture-hardening`. Read the
matching section before running a phase. `SKILL.md` has the short version +
success criteria; this file has the *how* and the judgment calls.

Throughout: **cite evidence** (`file:line`, roadmap §, or `BUG-###` when
`docs/bug-archive.md` exists). An assertion without a pointer is a Phase-2 finding
waiting to happen.

---

## Phase 1 — Mapping & Visualization

### Order of operations
1. Read `repo-map.md`, then the existing `docs/architecture/architecture-map.md`
   (if present). Diff your mental model against it — you are *updating*, not
   regenerating.
2. Confirm the execution-layer table against `tauri.conf.json`,
   `src-tauri/capabilities/default.json`, and `src-tauri/src/lib.rs`.
3. Enumerate import/export surface from `src/import-export/importer.ts` when it
   exists — otherwise from roadmap §4 types and planned module map §9.
4. Confirm storage owners against roadmap §4 and `src/friends/profiles-store.ts`
   (or note as planned if not yet implemented).

### Diagrams to maintain (recipes in `diagram-cookbook.md`)
- **Context map** (`flowchart`): WebView + Rust shell + app data + peer artifacts,
  with edges labelled by Tauri IPC, fs paths, or import channels.
- **Data flow** (`flowchart`): profile edit → `ProfilesStore` → export QR →
  import → canonical `ImportedProfile` → friend dots on globe. Mark sun module
  feeding both lighting and status.
- **State machine** (`stateDiagram-v2`): pick ONE load-bearing lifecycle. Good
  candidates: import deduplication (`ParseInput → ValidateSchema → CheckDuplicate`),
  or roadmap phase progression (Phase 0→5). Don't draw all state at once.
- **Sequence** (`sequenceDiagram`): one path across UI → import adapter →
  `importProfile()` → `ProfilesStore` → globe refresh. Shows module-boundary
  discipline (globe never parses QR).

### Heuristics
- **Render-check** every diagram (Mermaid syntax errors are silent in plain MD).
- Prefer **stable identifiers** over line numbers in diagrams (module names,
  store filenames, function names) — they survive refactors; line numbers don't.
- If a diagram needs >~15 nodes, you're mixing altitudes — split it.
- The map is an **index + cross-cutting view**, not a re-host of roadmap internals.
  Link to `docs/dev-workspace/v0-initialization-roadmap.md`; don't restate §4 verbatim.

### Done when
The success criteria in `SKILL.md` are met *and* you can answer "where would a
new X live?" for X ∈ {globe visual, sun calc tweak, friend field, import channel,
Tauri plugin, settings datum} straight from the map + extension-points registry.

---

## Phase 2 — Deep Understanding & Self-Critique

The value here is **honesty about uncertainty**. A confident-sounding map that's
subtly wrong costs more than an explicit "I'm not sure about Y."

### Invariant extraction
For each first-class concern, write the invariant as a falsifiable sentence and
cite its enforcer. Examples grounded in planette:
- *Sun calc↔globe:* "Globe lighting and friend status both consume `SunState`
  from `src/time/sun-position.ts` at the same timestamp" — roadmap I4; violated
  if `GlobeScene.ts` keeps static `DirectionalLight` after Phase 1.
- *Visual composition:* "Friend dots are additive overlays; they never drive
  globe lighting" — `globe/friend-dots.ts` must not import sun shader internals
  beyond position; lighting from sun module only.
- *Import contracts:* "Every import path normalizes through `importProfile()`
  before persistence" — roadmap I5; manual add and QR import must not bypass.
- *State ownership:* "`ProfilesStore` is the sole writer to `profiles.json`" —
  roadmap I3/I7; UI and importer call store APIs only.

### Money-path traces (do ≥2)
Walk a real user outcome through every layer and verify the code matches the map.
Strong candidates:
- **Phase 0 as-built:** `npm run tauri dev` → `main.ts` → `GlobeScene` rAF loop
  → resize/dispose. Confirms WebView-only path with no persistence.
- **Target QR round-trip (planned):** edit My Profile → export QR → paste image →
  `importer.importProfile` → `ProfilesStore` → `friend-dots` + `status.ts` →
  render. Mark unverifiable sections explicitly if modules are still `.gitkeep`.
- **Sun-driven globe (Phase 1):** UTC now → `sun-position.ts` → shader uniform →
  visible terminator moves over 24h test window.

### Self-critique checklist (write the answers down)
- Which claims did I *assume* vs *verify*? List the assumed ones.
- Where do two docs (or doc vs code) disagree? Name both.
- What coupling surprised me? (e.g. Tauri fs plugin permission must land before
  store tests; globe bundle size vs widget perf budget.)
- "If I changed X, what breaks?" for each first-class concern.
- **Confidence ledger:** subsystem → High/Med/Low → one-line evidence.

Open ADR stubs (`assets/adr.template.md`) for anything that needs a decision —
a stub with just Context + Question is fine; Phase 3 or a feature may resolve it.

---

## Phase 3 — Targeted Hardening (scoped)

The failure mode to avoid is a refactor wishlist. Roadmap invariant I7 says
keep modular boundaries — apply the *smallest faithful change* here.

### Candidate generation
Pull from two wells:
1. **Phase-2 Low-confidence** items (uncertainty is risk).
2. **Recurring bug classes** in `docs/bug-archive.md` when it exists. Look for
   *patterns*: static lights after sun module, duplicate write paths to JSON,
   importer schema drift vs QR payload, rAF running when tray-hidden, capability
   permission out of sync with Rust plugins. A class that bit twice will bite the
   next feature too.

### ROI scoring (keep only the high ones)
```
ROI ≈ (impact_on_upcoming_work × bug_likelihood) ÷ cost
```
- *impact_on_upcoming_work* — does it make the next roadmap phase cheaper?
- *bug_likelihood* — has this class already recurred? Is it on a hot seam?
- *cost* — lines touched, blast radius, test burden. If cost spans WebView + Rust
  + store, it's probably too big for one item — split or defer.

### Scope each kept item (template)
- **Item / class it kills**
- **Evidence** (`BUG-###`, roadmap invariant, or Phase-2 finding)
- **Invariant it protects** (ties back to a first-class concern)
- **Surgical change** (files, ~size)
- **Blast radius** (what could regress; which layers)
- **Verification hook** (`npm run build`, sun-calc unit test, `tauri dev` smoke)
- **Out of scope / Non-goals** — *mandatory*. Name the bigger version you are
  deliberately **not** doing, and why. (e.g. "Not SQLite migration in the same
  sprint as ProfilesStore scaffold — JSON-first per ADR-0002.")

### When you actually change code
Use the repo's bug-fix comment style at every touched site:
```
// BUG FIX: <name>
// Fix: <what was wrong / what changed>
// Sync: <other locations that must stay in sync>   (omit if only one site)
```
Run `npm run build` and, for globe/import changes, a `npm run tauri dev` visual
smoke pass.

---

## Phase 4 — Living-Documentation Standards

### Placement & linkage
- New architecture docs → `docs/architecture/`.
- Maintain `docs/architecture/README.md` as the **outbound index** and add an
  **inbound** link from each architecture doc back to
  `docs/dev-workspace/v0-initialization-roadmap.md` for product scope.
- Header every living doc with: status, audience, the stable tag/branch it
  reflects, and a one-line "this file wins for current <topic>" claim.

### Versioning & changelog
- `architecture-map.md`: `vMAJOR.MINOR`; MINOR for additive refresh, MAJOR when
  an execution layer, persistence class, or import primitive is added or removed.
  Dated changelog at top.
- Registries (`extension-points.md`, `hardening-backlog.md`) version
  independently — e.g. "Globe rendering — v2".

### Carry-forward block (the anti-context-loss device)
End every major doc with a fenced, ≤20-line block a user can paste into a brand
new chat to re-seed it. It should name: branch, map version, the four first-class
concerns' current state in a phrase each, the top open question, and the single
command to re-run (`architecture-hardening resume`). Keep it copy-paste clean —
no prose around it.

### Update-don't-duplicate
Before creating a file, grep `docs/` for the topic. Extend the canonical owner if
one exists. Only create new for a genuinely new subsystem. State the grep result
in your response ("checked docs/ for X; extending roadmap §N" or "extending
architecture-map §Y").

---

## Feature-integration mode

Run this instead of the full sweep when the user is about to build something.

1. **Locate the seam.** Which extension point does it use
   (`docs/architecture/extension-points.md`)? If none fits, that gap *is* the
   first finding — propose where the seam should be.
2. **Test against the four concerns:**
   - *Sun calc↔globe:* does it affect lighting or status? Must it consume
     `sun-position.ts` rather than ad-hoc `Date` math?
   - *Visual composition:* which layer (globe base / atmosphere / dots / HUD)?
     New layers must stay additive unless an ADR says otherwise.
   - *Import/export:* new channel? Must funnel through `importProfile()` with
     schema validation and dedup.
   - *State ownership:* new persisted field? Who is the single writer? Does it
     belong in `profiles.json` or separate settings?
3. **Emit only the hardening that de-risks *this* feature** (mini Phase 3).
4. **Output an ADR** (`assets/adr.template.md`) proposing the integration, and
   update the extension-points registry if a new seam is introduced.

The win: the feature lands cleaner *because* the integration was reasoned about
against the spine before code was written — and the ADR captures *why* for the
session that maintains it later.

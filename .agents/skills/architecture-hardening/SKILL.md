---
name: architecture-hardening
description: >-
  Map, audit, and harden the architecture of the planette Tauri v2 desktop
  widget, and keep living, versioned, diagram-rich docs in docs/architecture/
  that survive context loss between sessions. Use this skill WHENEVER the user
  wants to understand or document how the app fits together; trace data or state
  flow across the WebView / Rust shell / local app-data / peer-artifact layers;
  review maintainability, tech debt, coupling, or the sun-calc-vs-globe-lighting
  boundary; plan how a NEW feature (globe visual, friend dot style, import path,
  storage adapter, Tauri plugin) will integrate BEFORE building it; or asks for
  an architecture diagram, ADR, extension-point map, or a "get me back up to
  speed on this codebase" summary. Also trigger on phrases like "architecture
  map", "harden", "tech-debt audit", "how does X flow", "where does state live",
  "import contracts", "extension points", or right before a large refactor.
  Strongly prefer this skill over ad-hoc code exploration so hard-won context is
  captured durably instead of re-derived and lost.
---

# Architecture Analysis & Hardening — planette

A repeatable, four-phase workflow for understanding, documenting, and
incrementally hardening the **planette** Tauri v2 desktop widget as it grows.

The product it serves: a small frameless **Three.js** globe with real-time
day/night illumination, local-first friend profiles, and **stylized QR** sharing.
Two runtime layers (WebView + Rust shell), a strict **sun-calc-must-drive-globe**
promise, and a unified **importProfile()** contract. That complexity is modest
but only manageable if each session can regain deep context fast and leave the
next session better-oriented than it found it. **That carry-forward is the whole
point of this skill** — every artifact you produce is written for a future reader
(human or AI) who has *no memory of this conversation*.

## The prime directive: don't re-derive, extend

Before exploring code, **read what already exists** — re-deriving the map from
scratch wastes the session and risks contradicting documented truth:

1. `references/repo-map.md` — the durable skeleton of this repo (execution
   layers, boundaries, import contracts, storage owners, key files). Your
   60-second re-orientation. Read it first, every time.
2. `docs/architecture/architecture-map.md` — the **living, versioned** map this
   skill maintains (may not exist yet on first run — Phase 1 creates it).
3. The canonical subsystem docs, which **win on their topic** and must not be
   duplicated:
   - `docs/dev-workspace/v0-initialization-roadmap.md` — v0 scope, phased roadmap,
     data model, invariants I1–I7, module map §9.
   - `docs/architecture/extension-points.md` — integration seams registry.
   - `docs/architecture/hardening-backlog.md` — ranked anticipatory hardening.
   - `docs/bug-archive.md` — bug history when it exists; raw material for Phase 3.
   - `claude-progress.md` / `TODO.md` — sprint state and phase status.

If something in the code contradicts these docs, that is a **finding**, not a
fact to silently absorb — surface it (Phase 2) rather than overwriting either.

## Four phases (run all, or name one)

Each phase has a **Goal**, **Steps**, **Artifacts**, and **Success criteria**.
You can run the whole sequence or a single phase (see Invocation templates).
Detailed methodology and heuristics for every phase live in
`references/phase-playbooks.md` — read the matching section before running a phase.
Mermaid recipes live in `references/diagram-cookbook.md`.

---

### Phase 1 — Architecture Mapping & Visualization

**Goal:** A referenceable, visual, *current* map that a newcomer can use to
locate any subsystem in under two minutes.

**Steps:**
1. Re-orient from `references/repo-map.md` + the existing living map.
2. Inventory the **execution layers** and their boundaries (fixes in Rust do not
   transfer to the WebView and vice versa — see repo-map).
3. Draw/refresh four diagram families with Mermaid (recipes in the cookbook):
   - **Context map** — WebView, Rust shell, app data, peer artifacts.
   - **Data flow** — profile edit → export QR → import → store → globe dots.
   - **State machine** — one load-bearing lifecycle (import dedup, or app phase).
   - **Sequence** — one import or persistence path end-to-end (e.g. clipboard → importer → store → globe).
4. Write/refresh the **four first-class concern** sections — the spine of this
   codebase and must always be present:
   **sun calc↔globe lighting · visual composition · import/export contracts · state ownership.**
5. Refresh the **extension-points registry** (`docs/architecture/extension-points.md`)
   — seams where new globe/sun/friends/import/ui features plug in, versioned
   (e.g. "Globe rendering — v2").
6. Bump the map version and add a dated changelog line.

**Artifacts:** `docs/architecture/architecture-map.md` (versioned, Mermaid
embedded) · `docs/architecture/extension-points.md` (versioned).

**Success criteria:**
- Every execution layer, import primitive, and storage owner appears in the map.
- All four first-class concerns have a current section.
- Each diagram is spot-checked against code (cite the file you verified against).
- Version bumped; changelog dated; a "Resume in a new chat" block present (Phase 4).

---

### Phase 2 — Deep Understanding & Self-Critique

**Goal:** Move past description to the **load-bearing invariants** — and be
honest about where understanding is thin. A map that hides its own uncertainty
is worse than no map.

**Steps:**
1. For each first-class boundary, state the **invariant in one sentence** and
   cite the file (and line if stable) that enforces it. Example invariant: "Friend
   status and globe lighting both read the same `SunState` from `sun-position.ts`."
2. Trace **≥2 money paths** end-to-end (e.g. launch widget → live globe; QR
   export → paste import → dot on globe). Confirm the map predicts the code.
3. **Self-critique, explicitly** (don't bury it): assumptions you could not
   verify; places two docs disagree; coupling that surprised you; "what breaks
   if I change X." Rate confidence per subsystem **High / Med / Low** with evidence.
4. Record results as an **Invariants** section + a **Confidence ledger** in the
   map; open ADR *stubs* (`assets/adr.template.md`) for anything needing a decision.

**Artifacts:** Invariants + Confidence-ledger sections in the map · ADR stubs in
`docs/architecture/adr/`.

**Success criteria:**
- Every first-class concern has a one-line invariant + enforcing reference.
- ≥2 documented money-path traces.
- An explicit Low-confidence list exists — **no silent guesses**.

---

### Phase 3 — Targeted Hardening (scoped, not blanket)

**Goal:** The smallest changes that remove a *class* of future bugs or make the
*next* feature cheaper. This is anticipatory, high-ROI hardening — **not** a
refactor crusade.

**Steps:**
1. Generate candidates from Phase-2 Low-confidence items + recurring bug classes
   in `docs/bug-archive.md` when it exists (e.g. static lights after sun module
   lands, duplicate profile write paths, rAF running when widget hidden). Each
   candidate cites evidence.
2. Score each: **(impact on upcoming work × bug likelihood) ÷ cost.** Keep only
   the high-ROI few.
3. For each kept item, scope a **surgical** change: the invariant it protects,
   the blast radius, a test/QA hook, and — critically — an explicit
   **Out of scope / Non-goals** line that names the over-engineering you are
   *rejecting* and why (mandatory; see roadmap invariant I7 — no monolith).
4. If a feature is planned, show how each item makes that integration cleaner.
5. Annotate any code you actually change with the repo's bug-fix comment style.

**Artifacts:** "Hardening Backlog vN" (ranked table: item · evidence · ROI ·
blast radius · non-goals) in `docs/architecture/hardening-backlog.md` · ADRs for
structural choices.

**Success criteria:**
- Every item cites evidence (bug ref, roadmap invariant, or Phase-2 finding).
- Every item has explicit scope **and** non-goals.
- Nothing exceeds one focused sprint; at least one tempting-but-rejected
  over-engineering is named with its reason.

---

### Phase 4 — Living-Documentation Standards & Update Process

**Goal:** Guarantee the artifacts stay current and **survive context loss**, by
*extending* this repo's existing doc conventions rather than forking parallel docs.

**Steps:**
1. **Placement & linkage:** new architecture docs live in `docs/architecture/`;
   maintain `docs/architecture/README.md` as the outbound index; add inbound
   links back to `docs/dev-workspace/v0-initialization-roadmap.md` for product scope.
2. **Versioning:** every living doc carries `vMAJOR.MINOR` + a dated changelog;
   registries (extension-points, hardening backlog) version independently.
3. **Update triggers:** enumerate what forces a re-run — new execution layer,
   new persistence class, new import primitive, new globe shader pass, or a bug
   class repeating.
4. **Carry-forward block:** end every major doc with a ≤20-line "Resume in a new
   chat" block that re-seeds a cold session (paste-ready).
5. **Update-don't-duplicate:** before creating any doc, grep `docs/` for the
   topic; extend the canonical owner; only create a new file for a genuinely new
   subsystem. Verify with grep and say so.

**Artifacts:** `docs/architecture/README.md` (index + standards) · carry-forward
blocks appended to each living doc.

**Success criteria:**
- Index links resolve; every living doc has version + changelog + carry-forward block.
- Update triggers are enumerated.
- No parallel/duplicate doc created (grep-verified and stated).

---

## Feature-integration mode (cross-phase)

When the user is *about to add* a feature, don't run the full sweep — run the
focused integration analysis in `references/phase-playbooks.md`
(§ Feature integration). In short: locate the **extension point** it should use;
check it against the four first-class concerns (especially: does lighting/status
need the shared sun module, and do import paths normalize through
`importProfile()`?); name the **state/Tauri** surface it touches; then emit only
the Phase-3 hardening that de-risks *this* addition. Output an ADR proposing the
integration.

## Update-don't-duplicate rules (read before writing any doc)

- The canonical docs **win on their topic.** Add a cross-link; never restate
  their content in `docs/architecture/`. The architecture map is the *index and
  cross-cutting view*, not a re-host of roadmap §4 data models.
- One topic → one home. Bump the version *inside* the existing file — never
  `architecture-map-v2.md`.
- When superseding older notes, state "this file wins for current X; older docs
  remain authoritative for history."
- Keep the outbound index in `docs/architecture/README.md`.

## Invocation templates (paste these in a future session)

- **Full pass:** "Run architecture-hardening on the current branch — refresh the
  map and give me the confidence ledger + hardening backlog."
- **Phase 1 only:** "architecture-hardening Phase 1 — refresh the architecture
  map and diagrams for `<branch>`."
- **Phase 3 only:** "architecture-hardening Phase 3 — I'm about to add
  `<feature>`; give me scoped, evidence-backed hardening with non-goals."
- **Feature integration:** "architecture-hardening feature-integration — analyze
  how `<feature>` fits the current map and propose an ADR."
- **Cold resume:** "architecture-hardening resume — read docs/architecture/ and
  tell me the current architecture state and open questions in ~15 lines."

## Files in this skill

| Path | Read when |
|------|-----------|
| `references/repo-map.md` | Always first — durable repo skeleton + key files. |
| `references/phase-playbooks.md` | Before running any phase — full methodology + heuristics. |
| `references/diagram-cookbook.md` | When drawing/refreshing Mermaid diagrams. |
| `assets/architecture-map.template.md` | First Phase-1 run — copy to `docs/architecture/architecture-map.md`. |
| `assets/extension-points.template.md` | First extension-points run. |
| `assets/adr.template.md` | Every ADR (Phase 2/3/feature-integration). |

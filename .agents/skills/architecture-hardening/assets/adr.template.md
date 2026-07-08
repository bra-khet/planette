<!--
  TEMPLATE — copy to docs/architecture/adr/NNNN-short-title.md (zero-padded,
  incrementing). An ADR captures WHY a decision was made so a future session
  doesn't relitigate it. A stub with just Context + Decision-needed is valid
  (Phase 2 opens stubs; Phase 3 / feature-integration resolve them).
-->

# ADR-NNNN: <short decision title>

- **Status:** Proposed | Accepted | Superseded by ADR-MMMM | Rejected
- **Date:** <YYYY-MM-DD>
- **Reflects branch/tag:** <branch-or-tag>
- **Deciders:** <who / which session>

## Context

What forces a decision? Link the trigger — a Phase-2 finding, a roadmap
invariant, a `BUG-###` pattern (when `docs/bug-archive.md` exists), or a planned
feature. State the constraint honestly (Tauri permission model, bundle size,
widget perf budget, offline requirement, etc.).

## Decision

What we will do, in one or two sentences. If this is a stub, write
"**Decision needed:** <the question>" and leave the rest for later.

## First-class concern impact

- **Sun calc ↔ globe:** <does this affect lighting or status? shared sun module?>
- **Visual composition:** <which layer; additive or changes compositing order?>
- **Import/export:** <new channel or schema version? `importProfile()` changes?>
- **State ownership:** <new persisted field? sole writer? profiles.json vs settings?>

## Options considered

1. **<Option A>** — pros / cons / cost.
2. **<Option B>** — pros / cons / cost.
3. **Do nothing** — what we lose / what stays risky.

## Consequences

- **Positive:** <what gets cheaper or safer>
- **Negative / accepted cost:** <the over-engineering we deliberately avoided, and
  why — the anti-over-engineering guard>
- **Follow-ups:** <hardening-backlog items, doc updates, sync points>

## References

- Code: `<file:line>`
- Docs: `<roadmap §>` or `<architecture-map §>`
- Bugs: `<BUG-###>` (when applicable)
# ADR-0002: Hybrid Living Architecture Workflow (Diagrams-as-Code + tldraw)

- **Status:** Proposed
- **Date:** 2026-12-30
- **Authors:** Unisole Team

## Context
We want both **frontend** and **backend** system design maintained visually (tldraw-style) and **strictly kept up to date after every small or big change** across all developers. However, raw `.tldr` JSON canvas files produce noisy, unreadable Git diffs, cannot be reliably validated by CI, and make multi-developer PR reviews nearly impossible.

## Decision (Proposed)
Use a **two-track hybrid model**:
1. **Git Source of Truth (CI-Enforced):** Store diffable **diagrams-as-code** inside `docs/architecture/`:
   - **High-level C4 / Backend / System Topology:** **D2** (clean auto-layout, `d2 fmt --check`, compiles to SVG in CI) and/or **Structurizr C4 DSL** (model-driven single source of truth).
   - **PR-Inline Flows, Sequences & Screen Maps:** **Mermaid** (`.mmd` or embedded in `.md`) — natively rendered on GitHub/GitLab with clean diffs.
   - **API & Structural Truth (Auto-checked, not hand-drawn):** `OpenAPI` codegen + `dependency-cruiser` (or framework equivalent) so code cannot drift from declared boundaries.
2. **tldraw ("Sys Design") for Collaborative Visual Ideation & Wireframing:**
   - Keep tldraw for human-friendly UI screen layout, stakeholder demos, and early brainstorming.
   - Sync tldraw **at feature/milestone boundaries** (not every 5-line commit), and mirror the canonical screen inventory & flow in `docs/architecture/frontend/screens-map.md`.
3. **Strict Enforcement via PR Gates:**
   - `.github/CODEOWNERS` + `.github/pull_request_template.md` + `.github/workflows/architecture-guard.yml` (blocks PRs touching `apps/` without updating `docs/architecture/` or explicitly declaring `[skip-arch]` with a reason).

## Alternatives Considered
- **tldraw-only (committing `.tldr` JSON on every PR):** Rejected for CI enforcement. Merge conflicts on JSON coordinates break parallel devs, and reviewers cannot audit diffs visually inside GitHub PRs.
- **Pure Mermaid-only:** Good for sequences & READMEs, weaker for complex multi-service system topologies without a central model.

## Consequences
- **Positive:** Real, enforceable Git diffs; automated syntax/drift checks; AI agents can read & edit `.d2`/`.mmd` text directly inside PRs (unlike dragging shapes on a canvas).
- **Negative / Trade-offs:** Minor learning curve for D2/Mermaid/C4 DSL; requires choosing D2 vs Structurizr before enabling full compiler CI steps.

# Enforcing Living System Design (Frontend & Backend)

## Core Truth
You **cannot** strictly enforce raw **tldraw JSON** updates on every PR in a multi-developer repo:
- Coordinate JSON diffs are unreadable in PR review.
- Parallel developers hit nasty merge conflicts.
- CI cannot validate architectural rules against freehand shapes.

## The Recommended Two-Layer System
| Layer | Tool | Purpose | Enforcement |
| :--- | :--- | :--- | :--- |
| **1. Git Architecture (Strict, Every PR)** | **Mermaid** (`.mmd` / inline) + **D2** (`.d2`) + optional **Structurizr C4** | Frontend screen flows, backend modules, sequences, DB ERD | **Hard CI gate** (`architecture-guard.yml`), `CODEOWNERS`, PR template |
| **2. Structural & API Truth (Zero Manual Drift)** | **OpenAPI codegen** + **dependency-cruiser** | Guarantees code imports & API types never drift from spec | **Hard CI gate** (`git diff --exit-code` on generated files) |
| **3. Collaborative UX Canvas (Milestones)** | **tldraw (`Sys Design`)** | Visual UI wireframing, team ideation, stakeholder demos | Synced at sprint/milestone reviews (noted in PR description) |

## Enforcement Ladder (Rollout Recommendation)
1. **Day 1 (Already scaffolded):**
   - Enable GitHub **Branch Protection** on `main`: require PR + passing `architecture-guard` workflow + `CODEOWNERS` review for `/docs/architecture/`, `/docs/adr/`, `AGENTS.md`.
   - Use PR template checkbox requiring developers to update `docs/architecture/` or explicitly apply the `skip-arch` label (with written reason in the PR).
2. **Once `apps/web` & `apps/api` exist:**
   - Add **D2** CLI check (`d2 fmt --check .` + compile `.d2` → `.svg`) and/or **Mermaid CLI** (`mmdc`) check.
   - Add **OpenAPI / Zod codegen** drift check (`git diff --exit-code`).
   - Add **`dependency-cruiser`** validation enforcing module boundaries (e.g., UI cannot touch DB; Mentor-Batch assignment stays single-source).
3. **Optional Power Move:**
   - Auto-generate a PR comment rendering changed `.d2`/`.mmd` diagrams as SVG so reviewers inspect visual diffs directly inside GitHub PRs.
   - Periodically sync major UX milestones back onto the tldraw board using MCP tooling!

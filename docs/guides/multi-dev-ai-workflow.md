# Multi-Developer AI-Native Workflow Guide

How multiple developers share high-quality context in **Unisole LMS v2** when ~99% of code is AI-generated.

## 1. Golden Rules
- **Context lives in Git, not in chat history.** If an AI needed a clarification to do good work, write the distilled rule/decision into the repo before closing the session.
- **One Source of Truth (`AGENTS.md`).** Never maintain duplicate rule sets for Cursor vs Claude vs Copilot vs Antigravity.
- **Respect the instruction budget.** Keep root `AGENTS.md` under 100 lines. Put domain rules in `apps/web/AGENTS.md` / `apps/api/AGENTS.md`.
- **Prevent merge conflicts in `memory-bank/`.** Never write branch progress into `activeContext.md`. Use `memory-bank/tasks/<ticket>-<slug>.md` for branch-local state.

## 2. Daily Developer + AI Ritual
### Starting a Task
1. Pull latest `main`.
2. Create feature branch (`feat/<ticket>-<slug>`).
3. Create `memory-bank/tasks/<ticket>-<slug>.md` from the template.
4. Prompt your AI agent: *"Read `AGENTS.md`, `memory-bank/activeContext.md`, and the relevant scoped `AGENTS.md` + `docs/architecture/` file before planning."*

### While Coding
- Whenever the AI repeats a mistake, add **1 concise line** to **Gotchas** in the nearest `AGENTS.md`.
- Whenever you make a non-trivial technical choice, add an ADR (`docs/adr/NNNN-title.md`).
- Whenever a screen, route, API contract, or DB table changes, update `docs/architecture/` **in the same commit/PR**.

### Finishing / PR
1. Run lint, typecheck, tests, and diagram checks.
2. Fill out `.github/pull_request_template.md` (including Architecture & Context Impact).
3. When merged, fold lasting facts into `memory-bank/systemPatterns.md` or `docs/adr/` and remove or archive the task file.

## 3. Why Not a Single `context.md` / `rules.md`?
Empirical 2025–2026 findings show bloated monolithic context files **hurt** agent accuracy and raise token costs by 20%+ because agents over-obey stale or irrelevant instructions. Splitting context into **root invariants + path-scoped rules + memory bank + immutable ADRs** maximizes signal-to-noise.

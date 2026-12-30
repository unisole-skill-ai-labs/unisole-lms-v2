# ADR-0001: AI-Native Multi-Developer Context System

- **Status:** Accepted
- **Date:** 2026-12-30
- **Authors:** Unisole Team

## Context
99% of coding in **Unisole LMS v2** will be AI-driven by multiple developers potentially using different AI tools (Cursor, Claude Code, Antigravity, GitHub Copilot, Codex, Windsurf, Aider). Without a strict, shared context structure, repos quickly suffer from "context chaos," stale wikis, and bloated root prompts that degrade model accuracy and increase token usage.

## Decision
Adopt a **Three-Layer Context Architecture** grounded in 2025–2026 industry best practices:
1. **Lean Root Constitution (`/AGENTS.md`):** Strict instruction budget (<100 lines). Universal commands, boundaries (Always / Ask First / Never), and distilled Gotchas. All tool-specific files (`CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`) are thin pointers back to `AGENTS.md`.
2. **Scoped Rules (`apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `.agents/rules/`):** Frontend and backend conventions load only when working inside those directories (progressive disclosure / nearest-file-wins).
3. **Structured Shared Memory & Immutable History:**
   - `memory-bank/` holds product context, system patterns, tech context, high-level shared `activeContext.md`, progress log, and **per-task files in `memory-bank/tasks/`** to eliminate merge conflicts.
   - `docs/adr/` stores immutable MADR records so AI agents understand *why* decisions were made.

## Alternatives Considered
- **Single giant `rules.md` / `context.md`:** Rejected. Research shows bloated context files increase token overhead and error rates because agents follow stale or irrelevant rules too literally.
- **Tool-specific duplicated rule files:** Rejected. Duplicates inevitably drift across developers using different editors/agents.

## Consequences
- **Positive:** High-signal context sharing, minimal merge conflicts, cross-tool compatibility, durable reasoning history.
- **Negative / Trade-offs:** Developers and PR reviewers must maintain discipline to keep `AGENTS.md` lean and update `memory-bank/` & ADRs inside PRs.
- **Required updates:** Add CI check verifying `AGENTS.md` stays within the instruction budget (included in `.github/workflows/architecture-guard.yml`).

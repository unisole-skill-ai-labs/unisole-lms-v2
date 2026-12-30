# ADR-0004: Frontend Tech Stack (React + Vite + TypeScript + Tailwind)

- **Status:** Accepted
- **Date:** 2026-12-30
- **Authors:** Unisole Frontend Team

## Context
`unisole-lms-v2` needs a fast, modular local frontend to implement the 72-screen v2 LMS UI cleanly while matching existing Unisole frontend repos (`unisole-lms`, `unisole-seo`) and preparing for future OpenAPI type generation from `docs/contracts/openapi.yaml`.

## Decision
Use **React 18 + TypeScript 5.6 (strict) + Vite 5 + Tailwind CSS 3 + React Router v6 + Lucide Icons**, with an in-memory typed store (`src/data/mockDb.ts`) during local UI prototyping before wiring generated OpenAPI clients.

## Alternatives Considered
- **Next.js App Router:** Unnecessary SSR complexity for an authenticated SPA LMS dashboard.

## Consequences
- **Positive:** Instant HMR, strict TypeScript safety, zero-friction alignment with other Unisole React apps.
- **Required updates:** `AGENTS.md` (Section 1 commands), `memory-bank/techContext.md`.


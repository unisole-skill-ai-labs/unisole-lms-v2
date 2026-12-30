# Product Context — Unisole LMS v2

## What We Are Building
**Unisole LMS v2** is a clean, revamped **Frontend** for our EdTech LMS, connecting to our **existing backend repository** (reused rather than rewritten).

> **Important boundary:** Reusing the old backend does **not** mean blindly porting old UI screens or NEP-only program workflows. Our v2 UX follows our own clean design on the `Sys Design` tldraw board; program-conditional features will be defined deliberately later.

## Primary Personas
1. **Admin** — Manages mentors, batches, mentor↔batch assignments, broadcasts, Telegram verification, and can masquerade/impersonate a learner to troubleshoot.
2. **Mentor** — Manages assigned batches, schedules lectures, uploads study material, creates/reviews assignments, verifies daily logbooks, communicates via unified inbox and broadcasts.
3. **Student / Learner** — Attends lectures, views transcripts and study materials, submits assignments, logs daily hours (Theory / Practical / Field), tracks attendance & performance, rates mentors/sessions, chats with mentors, reads announcements, and verifies Telegram.

## Core Product Design Artifact
- **Live tldraw Wireframe Board ("Sys Design"):** https://www.tldraw.com/f/BGtTkxjvn7t2CHXpugLGk
- **Git-tracked Mirror:** [../docs/architecture/frontend/screens-map.md](../docs/architecture/frontend/screens-map.md) (72 named screens)

## Core Engineering Theme
- **Always-Alive AI Context:** Multiple developers running AI coding agents across **two separate repos** must always share accurate, fresh, CI-enforced context — zero stale docs, zero hallucinated endpoints.

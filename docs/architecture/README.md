# Living Architecture — Unisole LMS v2 (Frontend Repo)

This directory is the **Git-tracked, CI-enforced source of truth** for **Frontend** architecture and **cross-repo backend integration**.

## Directory Map
- [`frontend/screens-map.md`](./frontend/screens-map.md) — Canonical inventory of all **72 screens** (Admin, Mentor, Student) & Mermaid navigation flow.
- [`backend-integration.md`](./backend-integration.md) — Cross-repo integration map (`unisole-lms-v2` ↔ **Existing Backend Repo** via auto-synced `docs/contracts/`).
- [`flows/masquerade-learner.mmd`](./flows/masquerade-learner.mmd) — Sequence diagram for Admin → Student impersonation flow.
- [`tldraw-sync.md`](./tldraw-sync.md) — Live tldraw wireframe board URL, baseline (`703` shapes), and visual conventions.

## Note on Backend Internals
Because we are **reusing the existing backend repository** separately (ADR-0003), backend internal modules & DB ERD live in the **backend repo's** `docs/architecture/`, while this repo consumes the auto-synced API snapshot in [`../contracts/`](../contracts/README.md).

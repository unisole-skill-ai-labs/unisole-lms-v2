# Cross-Repo Backend Integration Architecture

> **Two-Repo Boundary:** This repository owns the **v2 Frontend**. The **existing backend repository** owns APIs, DB schema, auth, business logic, and `openapi.yaml`.

```mermaid
flowchart LR
  subgraph BE["Existing Backend Repo (Separate)"]
    Routes["API Routes / Controllers"]
    Spec["openapi.yaml + backend-summary.md"]
    BE_CI["CI: validate + repository_dispatch"]
    Routes --> Spec --> BE_CI
  end

  subgraph FE["Unisole LMS v2 — Frontend Repo (This Repo)"]
    AutoPR["consume-backend-contract.yml (Auto-PR)"]
    Contracts["docs/contracts/ (Read-Only Snapshot)"]
    Types["Generated API Client Types"]
    AgentsMD["AGENTS.md (Active Contract SHA)"]
    UI["v2 UI Screens (72-Screen Design)"]
    AutoPR --> Contracts
    AutoPR --> AgentsMD
    Contracts --> Types --> UI
  end

  BE_CI -- "backend-contract-updated" --> AutoPR
```

## Integration Rules
1. **Contract-First:** Any feature needing a new/changed endpoint merges in the **backend repo first** → auto-PR updates `docs/contracts/` here → frontend feature PR builds against generated types.
2. **Auth & Impersonation (`Masquerade Learner`):** Confirm exact backend impersonation token/actor claims & stop-endpoint inside `docs/contracts/backend-summary.md` before implementing `Student Profile Screen` → `Student Dashboard Screen`.
3. **Environment Configuration:** Store only `.env.example` keys here (e.g., `VITE_API_BASE_URL` or `NEXT_PUBLIC_API_BASE_URL` — TBD once frontend framework is locked).
4. **No Legacy UI Assumptions:** Reusing the old backend does **not** mean porting old UI screens or NEP-only workflows blindly. Conditionals/programs are still handled intentionally per v2 design.

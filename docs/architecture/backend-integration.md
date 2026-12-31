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
1. **Contract-First & Non-Breaking `/api/v2/*` Facade:** Existing backend repo (`unisole-skill-ai-labs/unisole-engine`) already serves `unisole-admin`, `unisole-lms`, and `unisole-seo` on `/api/admin/*`, `/api/lms/*`, and `/api/auth/*`. Add new v2 endpoints under **`/api/v2/*`** wrapping existing services (`batchesService`, `logbookService`, `authService`, `noticesService`, etc.) so existing apps experience **zero breakage**.
2. **Auth & Impersonation (`Masquerade Learner`):** Reuse existing `POST /api/auth/impersonate` and `POST /api/auth/impersonate/stop` (RFC 8693 `act` claim + `authAuditLogs` + `blockDuringImpersonation` middleware).
3. **Environment Configuration:** Store only `.env.example` keys here (`VITE_API_BASE_URL`, `VITE_USE_MOCK=false` when wired).
4. **No Legacy UI Assumptions:** Reusing the old backend does **not** mean porting old UI screens or NEP-only workflows blindly. Conditionals/programs are still handled intentionally per v2 design.
5. **Backend Repo Reference:** `unisole-skill-ai-labs/unisole-engine` (branches: `staging` → `production`).
6. **SSO Handoff (`/sso`):** `SsoCallbackScreen` exchanges one-time `?code=...` tokens from `unisole-seo` (`crs_int_*` / `pwy_int_*` internship redirects) via `POST /api/auth/sso/exchange`, stores the returned JWT/refresh token, and routes learners to `/student` (staff to their portal home).
7. **Lazy Batch Loading & Overview (`GET /api/v2/admin/overview`):** Admin/mentor boot loads only mentors, batches, and overview KPIs (eliminating the N+1 40-batch storm); individual batch details load lazily via `ensureBatchLoaded(batchId)`, and student dashboard/profile display `enrolledCourses`.
8. **Mentor Portal Backend (`unisole-engine` `drizzle/0016_mentor_portal_backend.sql`):**
   - `GET /api/v2/batches` & `/:batchId` return enriched `attendanceAvg`, `completionAvg` (lecture pace), `pendingLogs`, `pendingSubmissions`, and `unreadMessages` so the Mentor **My Batches** dashboard and notification bell stay accurate with lazy batch loading.
   - Student phone numbers are redacted (`null`) server-side for non-admin mentors across roster, Telegram list, and logbooks.
   - `lessons.meeting_link` (`classLink`) is separated from post-class `lessons.video_url`; mentors manage `videoUrl`, transcripts (`DELETE /transcript`), soft-deletes, numeric submission `marks` (`0–500`), bidirectional chat read receipts (`delivered_at` / `read_at`), and persistent `notices.channel` + `notice_reads` receipts.
9. **Student Telegram Self-Connect (`GET /api/telegram-bot/me`):** Unlinked students see a shared `TelegramConnectBanner` on Dashboard, Profile & Settings, and Telegram Status that links directly to `https://t.me/<botUsername>?start=link` (using the live `botUsername` from the backend in non-mock builds, never hardcoding the test bot in prod). Linking stays disabled during masquerade and includes a live status refresh control.

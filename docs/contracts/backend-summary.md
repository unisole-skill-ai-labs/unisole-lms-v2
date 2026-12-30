# Backend Contract Summary — `unisole-engine` (`/api/v2/*` & `/api/auth/*`)

- **Source Repo:** `unisole-skill-ai-labs/unisole-engine`
- **Status:** Additive `/api/v2/*` facade implemented (zero breaking changes to `/api/admin/*` or `/api/lms/*`)

## Mounted v2 Endpoints
- **Health:** `GET /api/v2/health`
- **Auth & Masquerade (Existing):**
  - `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `POST /api/auth/admin-login`, `GET /api/auth/me`
  - `POST /api/auth/impersonate` (Admin → Student, audit-logged), `POST /api/auth/impersonate/stop`
- **Mentors (`/api/v2/mentors`):**
  - `GET /api/v2/mentors`, `POST /api/v2/mentors`, `GET /api/v2/mentors/:mentorId`, `DELETE /api/v2/mentors/:mentorId`
  - `POST /api/v2/mentors/:mentorId/assign-batch`, `unassign-batch`, `transfer-batch`
- **Batches & Students (`/api/v2/batches`):**
  - `GET /api/v2/batches`, `POST /api/v2/batches`, `GET /api/v2/batches/:batchId`, `PATCH /api/v2/batches/:batchId`, `DELETE /api/v2/batches/:batchId`
  - `GET /api/v2/batches/:batchId/students`, `POST /api/v2/batches/:batchId/students`, `DELETE /api/v2/batches/:batchId/students/:studentUserId`
- **Lectures, Materials, Assignments & Logbooks (`/api/v2/batches/:batchId/...`):**
  - `GET /lectures`, `GET /lectures/:lectureId/transcript`, `GET /materials`
  - `GET /assignments`, `GET /assignments/:assignmentId/submissions`, `PATCH /submissions/:submissionId/review`
  - `GET /logbooks`, `PATCH /logbooks/:entryId/verify`
- **Inbox & Broadcasts (`/api/v2/batches/:batchId/...`):**
  - `GET /inbox`, `GET /inbox/students/:studentId`, `POST /inbox/students/:studentId`
  - `GET /broadcasts`, `POST /broadcasts`, `GET /broadcasts/telegram`
- **Student Portal (`/api/v2/student/...`):**
  - `GET /dashboard`, `GET /logbook`, `POST /logbook` (blocked in masquerade)
  - `POST /lectures/:lectureId/rate` (blocked in masquerade)
  - `GET /chat`, `POST /chat` (blocked in masquerade), `GET /announcements`

## Discovered Breakage Risks & Gotchas (Verified)
1. **`mentorId` Foreign Key:** `internship_batches.mentor_id` references `users.id` (NOT `mentors.id`). Always pass `users.id` as `:mentorId`.
2. **Assignment Submissions FK:** `lesson_assignment_submissions.assignment_id` references `lessons.id` (NOT `course_assignments.id`).
3. **Wrapped Service Return Shapes:** `batchesService.getRoster()` returns `{ batch, members }`, `batchesService.listBatches()` / `listMyBatches()` return `{ batches }`, and `logbookService.listStudentEntries()` / `listReviewEntries()` return `{ entries }` — `/api/v2/*` unwraps them so responses are flat arrays.
4. **Telegram Module Boundary:** `@unisole/telegram-bot` is an isolated module (`ENABLED_MODULES`); `/broadcasts/telegram` falls back safely when disabled.
5. **Masquerade Guard:** `POST /api/v2/student/logbook`, `/lectures/:id/rate`, and `/chat` enforce `blockDuringImpersonation` (`403 IMPERSONATION_ACTION_BLOCKED`).


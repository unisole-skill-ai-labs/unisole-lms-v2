# System Patterns — Unisole LMS v2

These are the **validated product & system design principles** established across design iterations on the live `Sys Design` tldraw board. Follow them across UI, API, and data modeling unless superseded by an ADR.

## 1. Core UX & Information Architecture Principles
1. **List-First Parent Screens → Detail Sub-Screens**
   - Parent management screens (`Mentor Management`, `Batches`, `Students List`, `Broadcast List`, etc.) stay clean: `Search / Filter` + primary `Add / Create` CTA + stacked entity rows.
   - All metrics, charts, and entity-specific actions live inside the entity's **Detail Screen** (`Mentor Details Screen`, `Batch Info Screen`, `Student Profile Screen`).
2. **Nest Metrics Where They Belong**
   - `AI Rating` (derived from `Class Transcripts`) and `Student Rating` are nested under **`Mentor Performance Screen`**.
   - Lecture `Transcript` lives under **`Lecture Details Screen`** (and `Batch Class Transcripts` → `Full Transcript Viewer`).
3. **Single Source of Truth**
   - Mentor ↔ Batch assignment is managed **only** under `Mentor Management` (`Assign / Unassign / Transfer Batch Between Mentors`). Do not duplicate mentor assignment controls inside `Batches`.
4. **No Redundant Analytics or Fluff Fields (Lean MVP Forms)**
   - Avoid duplicating attendance/rating summaries across multiple parent screens.
   - Keep create/edit/action forms minimal — drop unnecessary fields (`Reason`, `Notes`, `Role`, or already-known context like `Batch Name` / `Mentor Name`).
5. **Unified Chat (No Separate "Send New Message" Screen)**
   - Combine `Type Message` + `Attachment / Link` + `Send` in a single conversation screen (`Student Message Screen` / `Student Mentor Chat Screen`).
   - Broadcasts use an intermediate **`Broadcast List Screen`** between `Broadcasts Screen` and `Broadcast Details Screen`.
6. **Admin Impersonation / Masquerade Flow**
   - `Student Profile Screen` includes a **`Masquerade Learner`** action linking directly into **`Student Dashboard Screen`** so staff can inspect the learner experience in-place. (Exit banner, read-only guards, and audit logging must be designed carefully before production implementation.)

## 2. Wireframe Visual Conventions (tldraw)
- **Layout:** Left-to-right hierarchical tree; Admin/Mentor tree on the left, Student/Learner Portal placed side-by-side on the right.
- **Connectors:** Non-overlapping 90°-bent orthogonal arrows with arrowheads in dedicated gutters — never spaghetti diagonals.
- **Color Coding for Flows on tldraw:**
  - `blue` = ratings / performance / lectures / study material
  - `green` = batches / students / progress / profile
  - `violet` = attendance / counts / assignments / logbooks
  - `orange` = CRUD / inbox / broadcasts / announcements
- **Labels:** Proper Title Case screen names ~45px above each rectangle frame.

## 3. High-Level Screen Hierarchy Summary
- **Admin Root:** `Admin Dashboard Screen` → `Mentor Management Screen` & `Batches Screen`
- **Mentor Branch:** `Mentor Management` → `Mentor Details` → Performance (`Student Rating`, `AI Rating`), Batches List, Attendance, Students Breakdown, Add/Remove Mentor, Assign/Unassign/Transfer Batch
- **Batch Branch:** `Batches` → `Batch Info` (bottom row: `Batch Performance`, `Transfer Batch`, `Remove Batch`) → Students (`Add/Remove/List` → `Student Profile` → `Masquerade Learner`), Attendance, Student Performance, Lectures (`Schedule`, `Details`, `Class Transcripts` → `Full Transcript`), Study Material, Assignments (`List/Create/Details/Submissions/Review/Revision Note`), Logbooks (`List/Mentor View/Daily Logs/Review/Revision Note`), Inbox (`Students List` → `Student Message`), Broadcasts (`Broadcast List` → `Details`, `Create`, `Telegram Verification List`)
- **Student Portal (19 screens):** `Student Dashboard` → Lectures (`Details`, `Transcript`, `Rate Mentor/Session`), Study Material (`Viewer/Download`), Assignments (`Details`, `Submit`), Logbook (`Overview`, `Create/Edit`, `Details`), Performance & Attendance (`History`), Mentor Chat, Announcements (`Details`), Profile & Settings (`Telegram Verification`)

Full screen inventory: [../docs/architecture/frontend/screens-map.md](../docs/architecture/frontend/screens-map.md).

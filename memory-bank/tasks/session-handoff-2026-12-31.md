# Session Handoff — 2026-12-31

## Active Dev Environment
- Repo folder being edited: `/Users/girish/Developer/Unisole-Codebase/unisole-lms-v2`
- Running Vite dev server for this folder: `http://localhost:5175`
- Note: Another separate Vite server (`unisole-lms-v2-obsidian`) is running on `http://localhost:5176` — do NOT confuse the two.
- `.env` is set to `VITE_USE_MOCK=true` (local JSON mock mode).
- Local `localStorage` override key: `unisole_dev_env_mode` (must be `json` or cleared for JSON mode).
- Chrome remote debugging is currently OFF (`chrome://inspect/#remote-debugging`), so browser subagent cannot attach until enabled.

## Personal Global Rule (Local Only, NOT in repo)
- Saved at `/Users/girish/.gemini/GEMINI.md` (`~/.gemini/GEMINI.md`).
- Always reply in **Hinglish (Roman script)** — never Devanagari script.

## Completed Changes

### 1. Separate Login Routes & UIs (No Unified Login)
- **Student Login (`/login`)** — `src/pages/auth/LoginScreen.tsx`, `src/components/auth/MobileOtpForm.tsx`
  - OTP-only (password login / `getAuthMethods` / `CHANGE_PASSWORD` completely removed).
  - No links or redirects to Mentor/Admin login.
  - "Back to unisole.org" removed.
  - "New or existing learner — enter mobile number to start instantly." removed.
  - Clear "Student Portal" / "Welcome to Student Login" copy.
- **Mentor Login (`/mentor/login`)** — `src/pages/auth/MentorLoginScreen.tsx`
  - ID/Email/Phone + Password login.
  - Teal/emerald distinct theme (`AuthShowcase variant="mentor"`).
  - Strictly rejects `persona !== "mentor"` (blocks both `student` and `admin` accounts).
  - "Back to unisole.org" removed.
- **Admin Login (`/admin/login`)** — `src/pages/auth/AdminLoginScreen.tsx`
  - ID/Email/Phone + Password login.
  - Indigo distinct theme (`AuthShowcase variant="admin"`).
  - Rejects `student` and `mentor` accounts with clear redirect messages.
  - "Back to unisole.org" removed.
- **Routing & Showcase** — `src/App.tsx`, `src/components/auth/AuthShowcase.tsx`
  - Added `/mentor/login` route and authenticated redirect.
  - `UnauthRedirect`: `/admin/*`, `/mentors/*` → `/admin/login`; `/batches/*` → `/mentor/login`; else `/login`.

### 2. Local Mock Login Credentials (`src/data/mockAuth.json`)
Wired into `src/lib/v2Api.ts` when `USE_MOCK_DATA` is true:
- **Admin** (`/admin/login`): username `admin`, password `admin` (id: `adm-mock-1`)
- **Mentor** (`/mentor/login`): username `mentor`, password `mentor` (id: `mnt-mock-1`, Priya Verma)
- **Student** (`/login`): phone `9999999999`, OTP `1234` (id: `stu-mock-1`)

### 3. Removed Admin → Mentor/Student Role Switcher
- `src/components/layout/AppShell.tsx`:
  - Removed the `Preview Role` toggle (`admin` / `mentor` / `student`) from the sidebar.
  - Changed sidebar subtitle from `"Local Frontend Preview"` to actual portal label (`Admin Portal`, `Mentor Portal`, `Student Portal`).
  - Planned next feature (not built yet): **Admin → Mentor masquerade** (similar to existing student masquerade).

### 4. Local Mock Data Seeded from Prod HAR
- Source HAR at repo root: `./ye production se admin ka har file hai .har`
- `src/data/mockProdSeed.json`: **15** prod mentors + `mnt-mock-1` (Priya Verma), **40** batches, **538** students (light PII scrambling: kept original names, batch names, colleges, roll numbers; lightly masked phone last 4 digits, email/telegram last 2 chars).
- Top 3 batches assigned to `mnt-mock-1` (Priya Verma):
  1. `batch_3fa7f5d18ab0ba3a52947d8a` — `GDC Dharamshala – B.Sc. PMC` (62 students)
  2. `batch_98ff184eebdac2664e7113c4` — `RNTGC Sarkaghat – BCA` (58 students)
  3. `batch_6173d21634296398ddd4297a` — `RNTGC Sarkaghat – BA` (51 students)
- `src/data/mockMentorContent.json`: populated for all 40 batches matching exact `src/types/lms.ts` schema (no `as unknown as` casts).
  - For Priya Verma's 3 batches specifically (expanded):
    - **Lectures:** 12/batch (36 total — 9 completed with full transcripts + 3 scheduled)
    - **Materials:** 10/batch (30 total)
    - **Assignments:** 6/batch (18 total) & **225 submissions** (15 students/published assignment)
    - **Daily Logbooks:** 75/batch (225 total — 15 students × 5 logs each)
    - **Inbox Messages:** 60/batch (180 total — 15 threads × 4 messages each)
    - **Broadcasts:** 6/batch (18 total)

### 5. Bug Fixes in Mock Mode & Mentor Screens
- `src/data/mockDb.tsx`:
  - `clearAllSlices()` now returns early when `USE_MOCK_DATA` is true (previously wiped all mock data on login/logout!).
  - Added `import.meta.hot.accept(...)` for `mockProdSeed.json` and `mockMentorContent.json` so Vite HMR updates React state immediately.
- `src/pages/batches/BatchesListScreen.tsx`:
  - In mock mode, mentors now only see their own assigned batches (`b.mentorId === authUser.id`).
- `src/pages/batches/BatchLogbooksScreens.tsx`:
  - Students sorted by pending logs count (desc), then total logs count (desc).
- `src/pages/batches/BatchInboxScreens.tsx`:
  - Students sorted by active message count (desc) so populated threads show at the top.

## Open / Next Steps to Check in New Conversation
1. User still reported seeing fewer lectures/logs/messages in Priya Verma's Mentor view on `http://localhost:5175` — verify live in browser (after enabling `chrome://inspect/#remote-debugging` or checking exact URL/screenshot the user is looking at).
2. Double-check `git status` and ensure no sensitive prod HAR file (`./ye production se admin ka har file hai .har`) gets accidentally committed.
3. Build **Mentor Masquerade** for Admin (requested earlier as the replacement for the removed role toggle).
4. Last build status: `cd unisole-lms-v2 && npm run build` (`tsc --noEmit && vite build`) **passed cleanly**.

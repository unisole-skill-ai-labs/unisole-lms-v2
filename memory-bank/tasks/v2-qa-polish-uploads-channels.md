# Task: v2 QA Fixes, UI Polish, Live Uploads & 2-Channel Messaging

- **Date:** 2026-12-31
- **Branches:** `fix/v2-qa-bugs` (merged with `origin/staging` @ `9cc7c34`)

## Summary
- **AppShell & UI Polish:** Removed the top sticky breadcrumb/`Live API` header bar and bottom-left sidebar profile block; added a borderless top-right circular initials avatar dropdown (name, role, email/phone, Refresh data, Profile & Telegram for students, Sign out).
- **Mobile Polish (`390×844`):** Fixed row wrapping and zero horizontal overflow on Bulk Add Student list and Study Material List.
- **Live Content Creation & File Uploads:**
  - Enabled live creation for Lectures, Study Materials, Assignments, and versioned Transcripts (auto-creates course/module on empty pathways).
  - Added local file upload for transcripts (`.txt`, `.md`, `.vtt`, `.srt`, max 5 MB) and study materials (max 25 MB, blocking executables) via `/api/v2/materials/:id/file` authorized streaming.
  - Added `PhoneInput` country-code dropdown (default `IN +91`, E.164 validation) on Add Mentor and Add Student.
- **2-Channel Student Messaging:**
  - Added `batch_messages.channel` (`MENTOR` vs `ADMIN`).
  - Students switch between *Subject Doubt (Mentor)* and *Other / Support (Admin)*.
  - Admins can view and reply to both channels; mentors only see and reply to `MENTOR` doubts (`403` on `ADMIN`).
- **QA & RBAC Fixes:** Fixed live scoping for mentors/supervisors, duplicate mentor dedup, assignment vs material separation, notice batch scoping (`notices.batch_id`), masquerade exit race, and sign-out redirect target.

## Verification
- `tsc --noEmit && vite build` passed on `unisole-lms-v2`; `tsc` passed on `unisole-engine`.
- Automated API/RBAC/DB suites passed; Desktop `1440×900` and Android `390×844` Chrome checks passed with 0 console errors.

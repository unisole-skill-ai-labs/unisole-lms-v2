# Task: Mentor Login Credentials Generation & Password Reset

- **Date:** 2026-12-31
- **Branch:** `feat/mentor-login-credentials`

## Summary
- Enabled email, username, or phone login in `adminLogin` and returned `mustChangePassword`.
- Added admin-only `POST /api/v2/mentors/:mentorId/credentials` (and optional `generateCredentials: true` on mentor creation) using existing `generateTemporaryPassword()`, `hashPassword()`, `must_change_password = true`, and `auth_audit_logs`.
- Added **Generate Login / Reset Password** button & status badge on Mentor Details with a one-time **Copy Credentials** popup pointing to `${window.location.origin}/mentor/login` (and checkbox on Add Mentor).
- Moved the **Remove Mentor** action link from the Mentor Details header bar into the **Edit Mentor** form footer (`/mentors/:mentorId/edit` → `/mentors/:mentorId/remove`).
- Forced first-login password change on `/admin/login` using `ChangePasswordForm` and added `/profile/password` in the top-right avatar menu for ongoing password updates.

## Verification
- `tsc --noEmit && vite build` passed on `unisole-lms-v2`; `tsc` passed on `unisole-engine`.
- 15/15 automated API/DB tests passed (RBAC, bcrypt hashing, audit logs, email/username/phone login, forced change, reset invalidation).

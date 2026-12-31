# Task 3 — Batches Core, Students & Masquerade Learner (12 Screens)

- **Date:** 2026-12-30
- **Status:** Implemented (Ready for user local verification)

## Screens Implemented
1. `Batches Screen` (`/batches`)
2. `Add Batch Screen` (`/batches/new`)
3. `Batch Info Screen` (`/batches/:batchId`)
4. `Batch Performance Screen` (`/batches/:batchId/performance`)
5. `Transfer Batch Screen` (`/batches/:batchId/transfer`)
6. `Remove Batch Screen` (`/batches/:batchId/remove`)
7. `Batch Students List Screen` (`/batches/:batchId/students`)
8. `Add Student to Batch Screen` (`/batches/:batchId/students/add`)
9. `Remove Student from Batch Screen` (`/batches/:batchId/students/remove`)
10. `Student Profile Screen` (`/batches/:batchId/students/:studentId`) — includes `Masquerade Learner` CTA
11. `Batch Attendance Details Screen` (`/batches/:batchId/attendance`)
12. `Batch Student Performance Screen` (`/batches/:batchId/student-performance`)

## Updates (2026-12-31)
- Added Admin batch capacity (`1–200`, default `45`) in `Add Batch` and `Transfer Batch` (`PATCH /api/v2/batches/:batchId`).
- Added hostname-based `API_BASE` and `USE_MOCK_DATA` auto-detection in `src/lib/v2Api.ts` for staging & production.


# Frontend Screen Map — Unisole LMS v2

Synced from live tldraw board [`Sys Design`](https://www.tldraw.com/f/BGtTkxjvn7t2CHXpugLGk) (`703` shapes, `2026-12-30`).

## High-Level Flow (Mermaid)

```mermaid
flowchart LR
  AdminDash["Admin Dashboard Screen"]
  AdminDash --> MentorMgmt["Mentor Management Screen"]
  AdminDash --> Batches["Batches Screen"]

  MentorMgmt --> MentorDetails["Mentor Details Screen"]
  MentorDetails --> MentorPerf["Mentor Performance"]
  MentorPerf --> StudentRating["Student Rating"]
  MentorPerf --> AIRating["AI Rating (from Transcripts)"]
  MentorDetails --> MentorCRUD["Add / Remove Mentor & Assign / Unassign / Transfer Batch"]
  MentorDetails --> MentorViews["Batches List / Attendance / Students Breakdown"]

  Batches --> BatchInfo["Batch Info Screen"]
  BatchInfo --> BatchPerf["Batch Performance / Transfer / Remove Batch"]
  BatchInfo --> BatchStudents["Add / Remove / List Students"]
  BatchStudents --> StudentProfile["Student Profile Screen"]
  StudentProfile -. "Masquerade Learner" .-> StudentDash

  BatchInfo --> BatchLectures["Lectures List / Schedule / Details / Transcripts"]
  BatchInfo --> BatchMaterial["Study Material List / Upload"]
  BatchInfo --> BatchAssign["Assignments List / Create / Details / Submissions / Review / Revision"]
  BatchInfo --> BatchLog["Logbooks List / Mentor View / Daily Logs / Review / Revision"]
  BatchInfo --> BatchInbox["Inbox -> Students List -> Unified Student Message"]
  BatchInfo --> BatchBcast["Broadcasts -> Broadcast List -> Details / Create / Telegram List"]

  StudentDash["Student Dashboard Screen"]
  StudentDash --> StLec["Lectures / Details / Transcript / Rate Mentor"]
  StudentDash --> StMat["Study Material / Viewer"]
  StudentDash --> StAsg["Assignments / Details / Submit"]
  StudentDash --> StLog["Logbook Overview / Create-Edit / Details"]
  StudentDash --> StPerf["Performance & Attendance / History"]
  StudentDash --> StChat["Mentor Chat & Announcements"]
  StudentDash --> StProf["Profile & Settings / Telegram Verification"]
```

## Canonical Screen Inventory (72 Named Screens)

### Auth Entry Screens (2 — Live Portal Gate)
- Student Login Screen (`/login` — split-screen OTP/password, registration, temp password change; locks session to `/student/*`)
- Studio / Staff Login Screen (`/admin/login` — username/phone + password; blocks pure `STUDENT` accounts; routes Admin to `/` and Mentor/Supervisor/Coordinator to `/batches`)
- Auth flow diagram: `docs/architecture/flows/role-based-login.mmd`

### Admin Root (1)
- Admin Dashboard Screen

### Mentor Management Branch (13)
- Mentor Management Screen *(shows `No Login` status badge when credentials are not yet generated)*
- Mentor Details Screen *(includes Generate Login / Reset Password button + one-time Copy Credentials modal pointing to `/mentor/login`, and Edit Mentor; Remove Mentor moved inside Edit Mentor)*
- Mentor Performance Screen
- Mentor Student Rating Screen
- Mentor AI Rating Screen
- Mentor Batches List Screen
- Mentor Attendance Screen
- Students per Mentor Breakdown Screen
- Add Mentor Screen
- Remove Mentor Screen
- Assign Batch to Mentor Screen
- Unassign Batch from Mentor Screen
- Transfer Batch Between Mentors Screen

### Batches & Batch Operations Branch (38)
- Batches Screen *(clean cards without schedule/timing clutter)*
- Batch Info Screen *(inline Edit Name & Edit Capacity 1–200 in header; batch ID & schedule removed from subtitle; Admin-only read-only Group Chat card)*
- Batch Performance Screen
- Add Batch Screen *(supports configurable capacity 1–200, default 45)*
- Remove Batch Screen
- Transfer Batch Screen *(updates batch name, schedule, cohort status & capacity 1–200)*
- Add Student to Batch Screen *(inline Batch Capacity editor 1–200 in header, debounced punctuation-insensitive College/Program/Field-Topic filters with searchable datalists, B.Sc. sub-stream separation for Physics/Chemistry/Mathematics/Medical, `GenAI` abbreviation matching, paid-only candidates, plus live manual single-student creation with E.164 `PhoneInput`)*
- Remove Student from Batch Screen
- Batch Students List Screen *(on-demand live `syncBatchRoster` hydration so all batches beyond 25 sync immediately)*
- Student Profile Screen *(contains `masquarde leraner` action → `Student Dashboard Screen`)*
- Batch Attendance Details Screen
- Batch Student Performance Screen
- Batch Lectures List Screen
- Lecture Details Screen *(auto-synced recording & transcript from Google Meet; manual Add buttons removed when empty; inline Edit Date & Time)*
- Schedule New Lecture Screen *(live creation enabled)*
- Batch Class Transcripts Screen
- Full Transcript Viewer Screen *(versioned metadata, segment timestamps, local `.txt/.md/.vtt/.srt` upload & inline editor)*
- Study Material List Screen *(capitalized `All` filter, expandable cards, authorized file open/download, Delete button with confirm)*
- Upload Study Material Screen *(live creation with local file upload up to 25 MB, URL, or notes; Size/Duration input removed)*
- Assignments List Screen
- Create New Assignment Screen *(live creation enabled)*
- Assignment Details Screen
- Assignment Submissions List Screen
- Student Assignment Review Screen
- Assignment Revision Note Screen
- Logbooks List Screen
- Student Logbook Screen (Mentor View)
- Daily Logs List Screen
- Daily Log Entry Review Screen
- Log Entry Revision Note Screen
- Inbox Screen *(Mentor: prominent `1-to-1 Chats | Group Chat` toggle with inline Batch Group Chat; Admin: Central Messaging System redirect)*
- Students List Screen
- Student Message Screen *(Mentor: editable Mentor Chat + read-only Telegram / Admin tab showing Bot, Admin & deduplicated broadcasts; Admin: Central Messaging System redirect)*
- Broadcasts Screen
- Broadcast List Screen
- Create New Broadcast Screen
- Broadcast Details Screen
- Telegram Verification List Screen

### Student / Learner Portal Branch (20)
- Student Dashboard Screen
- Student Lectures List Screen
- Student Lecture Details Screen
- Student Class Transcript Screen
- Rate Mentor / Session Screen
- Student Study Material List Screen
- Material Viewer / Download Screen
- Student Assignments List Screen
- Student Assignment Details Screen
- Submit Assignment Screen
- Student Logbook Overview Screen
- Create / Edit Daily Log Screen
- Student Log Entry Details Screen
- Student Performance & Attendance Screen
- Student Attendance History Screen
- Student Mentor Chat Screen *(nav label `Chat`; prominent `Mentor Chat | Group Chat` toggle; 5-min own-message delete in Group Chat)*
- Student Announcements List Screen
- Announcement Details Screen
- Student Profile & Settings Screen
- Telegram Verification Screen

> When renaming, adding, or removing any screen in code, update **this file** and the diagram above in the same PR.

import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { LmsStoreProvider, useLmsStore } from "@/data/mockDb";
import { LoginScreen } from "@/pages/auth/LoginScreen";
import { AdminDashboardScreen } from "@/pages/admin/AdminDashboardScreen";
import {
  AddMentorScreen,
  MentorManagementScreen,
} from "@/pages/mentors/MentorManagementScreen";
import { MentorDetailsScreen } from "@/pages/mentors/MentorDetailsScreen";
import {
  MentorAIRatingScreen,
  MentorPerformanceScreen,
  MentorStudentRatingScreen,
} from "@/pages/mentors/MentorPerformanceScreens";
import {
  MentorAttendanceScreen,
  MentorBatchesListScreen,
  StudentsPerMentorScreen,
} from "@/pages/mentors/MentorViewsScreens";
import {
  AssignBatchToMentorScreen,
  RemoveMentorScreen,
  TransferBatchBetweenMentorsScreen,
  UnassignBatchFromMentorScreen,
} from "@/pages/mentors/MentorActionsScreens";
import { AddBatchScreen, BatchesScreen } from "@/pages/batches/BatchesListScreen";
import {
  BatchInfoScreen,
  BatchPerformanceScreen,
  RemoveBatchScreen,
  TransferBatchScreen,
} from "@/pages/batches/BatchInfoScreens";
import {
  AddStudentToBatchScreen,
  BatchAttendanceDetailsScreen,
  BatchStudentPerformanceScreen,
  BatchStudentsListScreen,
  RemoveStudentFromBatchScreen,
  StudentProfileScreen,
} from "@/pages/batches/BatchStudentsScreens";
import {
  BatchClassTranscriptsScreen,
  BatchLecturesListScreen,
  FullTranscriptViewerScreen,
  LectureDetailsScreen,
  ScheduleNewLectureScreen,
} from "@/pages/batches/BatchLecturesScreens";
import {
  StudyMaterialListScreen,
  UploadStudyMaterialScreen,
} from "@/pages/batches/BatchMaterialsScreens";
import {
  AssignmentDetailsScreen,
  AssignmentRevisionNoteScreen,
  AssignmentSubmissionsListScreen,
  AssignmentsListScreen,
  CreateNewAssignmentScreen,
  StudentAssignmentReviewScreen,
} from "@/pages/batches/BatchAssignmentsScreens";
import {
  DailyLogEntryReviewScreen,
  DailyLogsListScreen,
  LogEntryRevisionNoteScreen,
  LogbooksListScreen,
  StudentLogbookMentorViewScreen,
} from "@/pages/batches/BatchLogbooksScreens";
import {
  InboxScreen,
  InboxStudentsListScreen,
  StudentMessageScreen,
} from "@/pages/batches/BatchInboxScreens";
import {
  BroadcastDetailsScreen,
  BroadcastListScreen,
  BroadcastsScreen,
  CreateNewBroadcastScreen,
  TelegramVerificationListScreen,
} from "@/pages/batches/BatchBroadcastsScreens";
import { StudentDashboardScreen } from "@/pages/student/StudentDashboardScreen";
import {
  MaterialViewerDownloadScreen,
  RateMentorSessionScreen,
  StudentClassTranscriptScreen,
  StudentLectureDetailsScreen,
  StudentLecturesListScreen,
  StudentStudyMaterialListScreen,
} from "@/pages/student/StudentLearningScreens";
import {
  CreateEditDailyLogScreen,
  StudentAssignmentDetailsScreen,
  StudentAssignmentsListScreen,
  StudentLogEntryDetailsScreen,
  StudentLogbookOverviewScreen,
  SubmitAssignmentScreen,
} from "@/pages/student/StudentWorkScreens";
import {
  AnnouncementDetailsScreen,
  StudentAnnouncementsListScreen,
  StudentAttendanceHistoryScreen,
  StudentMentorChatScreen,
  StudentPerformanceAttendanceScreen,
  StudentProfileSettingsScreen,
  TelegramVerificationScreen,
} from "@/pages/student/StudentPortalMiscScreens";

const AppRoutes: React.FC = () => {
  const { isMockMode, authUser, authLoading, handleLoginSuccess } = useLmsStore();

  if (!isMockMode && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Connecting to Unisole Engine API...
      </div>
    );
  }

  if (!isMockMode && !authUser) {
    return <LoginScreen onSuccess={handleLoginSuccess} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<AdminDashboardScreen />} />

          {/* Task 2: Mentor Management (13 Screens) */}
          <Route path="/mentors" element={<MentorManagementScreen />} />
          <Route path="/mentors/new" element={<AddMentorScreen />} />
          <Route path="/mentors/:mentorId" element={<MentorDetailsScreen />} />
          <Route path="/mentors/:mentorId/performance" element={<MentorPerformanceScreen />} />
          <Route path="/mentors/:mentorId/performance/student-rating" element={<MentorStudentRatingScreen />} />
          <Route path="/mentors/:mentorId/performance/ai-rating" element={<MentorAIRatingScreen />} />
          <Route path="/mentors/:mentorId/batches" element={<MentorBatchesListScreen />} />
          <Route path="/mentors/:mentorId/attendance" element={<MentorAttendanceScreen />} />
          <Route path="/mentors/:mentorId/students" element={<StudentsPerMentorScreen />} />
          <Route path="/mentors/:mentorId/remove" element={<RemoveMentorScreen />} />
          <Route path="/mentors/:mentorId/assign-batch" element={<AssignBatchToMentorScreen />} />
          <Route path="/mentors/:mentorId/unassign-batch" element={<UnassignBatchFromMentorScreen />} />
          <Route path="/mentors/:mentorId/transfer-batch" element={<TransferBatchBetweenMentorsScreen />} />

          {/* Task 3: Batches Core, Students & Masquerade (12 Screens) */}
          <Route path="/batches" element={<BatchesScreen />} />
          <Route path="/batches/new" element={<AddBatchScreen />} />
          <Route path="/batches/:batchId" element={<BatchInfoScreen />} />
          <Route path="/batches/:batchId/performance" element={<BatchPerformanceScreen />} />
          <Route path="/batches/:batchId/transfer" element={<TransferBatchScreen />} />
          <Route path="/batches/:batchId/remove" element={<RemoveBatchScreen />} />
          <Route path="/batches/:batchId/students" element={<BatchStudentsListScreen />} />
          <Route path="/batches/:batchId/students/add" element={<AddStudentToBatchScreen />} />
          <Route path="/batches/:batchId/students/remove" element={<RemoveStudentFromBatchScreen />} />
          <Route path="/batches/:batchId/students/:studentId" element={<StudentProfileScreen />} />
          <Route path="/batches/:batchId/attendance" element={<BatchAttendanceDetailsScreen />} />
          <Route path="/batches/:batchId/student-performance" element={<BatchStudentPerformanceScreen />} />

          {/* Task 4: Batch Lectures, Transcripts & Study Material (7 Screens) */}
          <Route path="/batches/:batchId/lectures" element={<BatchLecturesListScreen />} />
          <Route path="/batches/:batchId/lectures/new" element={<ScheduleNewLectureScreen />} />
          <Route path="/batches/:batchId/lectures/transcripts" element={<BatchClassTranscriptsScreen />} />
          <Route path="/batches/:batchId/lectures/:lectureId" element={<LectureDetailsScreen />} />
          <Route path="/batches/:batchId/lectures/:lectureId/transcript" element={<FullTranscriptViewerScreen />} />
          <Route path="/batches/:batchId/materials" element={<StudyMaterialListScreen />} />
          <Route path="/batches/:batchId/materials/upload" element={<UploadStudyMaterialScreen />} />
          {/* Task 5: Batch Assignments & Logbooks Review (11 Screens) */}
          <Route path="/batches/:batchId/assignments" element={<AssignmentsListScreen />} />
          <Route path="/batches/:batchId/assignments/new" element={<CreateNewAssignmentScreen />} />
          <Route path="/batches/:batchId/assignments/:assignmentId" element={<AssignmentDetailsScreen />} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions" element={<AssignmentSubmissionsListScreen />} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId" element={<StudentAssignmentReviewScreen />} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId/revision" element={<AssignmentRevisionNoteScreen />} />
          <Route path="/batches/:batchId/logbooks" element={<LogbooksListScreen />} />
          <Route path="/batches/:batchId/logbooks/:studentId" element={<StudentLogbookMentorViewScreen />} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs" element={<DailyLogsListScreen />} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId" element={<DailyLogEntryReviewScreen />} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId/revision" element={<LogEntryRevisionNoteScreen />} />
          {/* Task 6: Batch Inbox, Broadcasts & Telegram List (8 Screens) */}
          <Route path="/batches/:batchId/inbox" element={<InboxScreen />} />
          <Route path="/batches/:batchId/inbox/students" element={<InboxStudentsListScreen />} />
          <Route path="/batches/:batchId/inbox/students/:studentId" element={<StudentMessageScreen />} />
          <Route path="/batches/:batchId/broadcasts" element={<BroadcastsScreen />} />
          <Route path="/batches/:batchId/broadcasts/list" element={<BroadcastListScreen />} />
          <Route path="/batches/:batchId/broadcasts/new" element={<CreateNewBroadcastScreen />} />
          <Route path="/batches/:batchId/broadcasts/telegram" element={<TelegramVerificationListScreen />} />
          <Route path="/batches/:batchId/broadcasts/:broadcastId" element={<BroadcastDetailsScreen />} />

          {/* Task 7: Student / Learner Portal (20 Screens) */}
          <Route path="/student" element={<StudentDashboardScreen />} />
          <Route path="/student/lectures" element={<StudentLecturesListScreen />} />
          <Route path="/student/lectures/:lectureId" element={<StudentLectureDetailsScreen />} />
          <Route path="/student/lectures/:lectureId/transcript" element={<StudentClassTranscriptScreen />} />
          <Route path="/student/lectures/:lectureId/rate" element={<RateMentorSessionScreen />} />
          <Route path="/student/materials" element={<StudentStudyMaterialListScreen />} />
          <Route path="/student/materials/:materialId" element={<MaterialViewerDownloadScreen />} />
          <Route path="/student/assignments" element={<StudentAssignmentsListScreen />} />
          <Route path="/student/assignments/:assignmentId" element={<StudentAssignmentDetailsScreen />} />
          <Route path="/student/assignments/:assignmentId/submit" element={<SubmitAssignmentScreen />} />
          <Route path="/student/logbook" element={<StudentLogbookOverviewScreen />} />
          <Route path="/student/logbook/new" element={<CreateEditDailyLogScreen />} />
          <Route path="/student/logbook/:logId" element={<StudentLogEntryDetailsScreen />} />
          <Route path="/student/logbook/:logId/edit" element={<CreateEditDailyLogScreen />} />
          <Route path="/student/performance" element={<StudentPerformanceAttendanceScreen />} />
          <Route path="/student/performance/attendance" element={<StudentAttendanceHistoryScreen />} />
          <Route path="/student/chat" element={<StudentMentorChatScreen />} />
          <Route path="/student/announcements" element={<StudentAnnouncementsListScreen />} />
          <Route path="/student/announcements/:broadcastId" element={<AnnouncementDetailsScreen />} />
          <Route path="/student/profile" element={<StudentProfileSettingsScreen />} />
          <Route path="/student/profile/telegram" element={<TelegramVerificationScreen />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export const App: React.FC = () => (
  <LmsStoreProvider>
    <AppRoutes />
  </LmsStoreProvider>
);

export default App;


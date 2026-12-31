import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { LmsStoreProvider, useLmsStore } from "@/data/mockDb";
import { homePathForPersona } from "@/lib/v2Mappers";
import type { PersonaRole } from "@/types/lms";
import { AdminLoginScreen } from "@/pages/auth/AdminLoginScreen";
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

const RoleRoute: React.FC<{
  allowed: PersonaRole[];
  children: React.ReactElement;
}> = ({ allowed, children }) => {
  const { isMockMode, persona, masqueradeStudentId } = useLmsStore();
  if (isMockMode) return children;
  const effectiveRole: PersonaRole = masqueradeStudentId ? "student" : persona;
  if (!allowed.includes(effectiveRole)) {
    return <Navigate to={homePathForPersona(effectiveRole)} replace />;
  }
  return children;
};

const UnauthRedirect: React.FC = () => {
  const location = useLocation();
  const isStaffPath =
    location.pathname.startsWith("/admin") || location.pathname.startsWith("/mentors");
  const targetLogin = isStaffPath ? "/admin/login" : "/login";
  const redirect =
    location.pathname !== "/" ? `?redirect=${encodeURIComponent(location.pathname + location.search)}` : "";
  return <Navigate to={`${targetLogin}${redirect}`} replace />;
};

const AppRoutes: React.FC = () => {
  const { isMockMode, authUser, authLoading, persona, masqueradeStudentId, handleLoginSuccess } =
    useLmsStore();

  if (!isMockMode && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Connecting to Unisole Engine API...
      </div>
    );
  }

  if (!isMockMode && !authUser) {
    return (
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <LoginScreen
                onSuccess={(user, token, refreshToken) =>
                  handleLoginSuccess(user, token, refreshToken, "student")
                }
              />
            }
          />
          <Route
            path="/admin/login"
            element={
              <AdminLoginScreen
                onSuccess={(user, token, refreshToken) =>
                  handleLoginSuccess(user, token, refreshToken, "staff")
                }
              />
            }
          />
          <Route path="*" element={<UnauthRedirect />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const effectiveRole: PersonaRole = masqueradeStudentId ? "student" : persona;
  const roleHome = homePathForPersona(effectiveRole);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Navigate to={roleHome} replace />} />
        <Route path="/admin/login" element={<Navigate to={roleHome} replace />} />

        <Route element={<AppShell />}>
          {/* Admin Dashboard (Admin only) */}
          <Route
            index
            element={
              <RoleRoute allowed={["admin"]}>
                <AdminDashboardScreen />
              </RoleRoute>
            }
          />

          {/* Task 2: Mentor Management (13 Screens — Admin only) */}
          <Route path="/mentors" element={<RoleRoute allowed={["admin"]}><MentorManagementScreen /></RoleRoute>} />
          <Route path="/mentors/new" element={<RoleRoute allowed={["admin"]}><AddMentorScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId" element={<RoleRoute allowed={["admin"]}><MentorDetailsScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/performance" element={<RoleRoute allowed={["admin"]}><MentorPerformanceScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/performance/student-rating" element={<RoleRoute allowed={["admin"]}><MentorStudentRatingScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/performance/ai-rating" element={<RoleRoute allowed={["admin"]}><MentorAIRatingScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/batches" element={<RoleRoute allowed={["admin"]}><MentorBatchesListScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/attendance" element={<RoleRoute allowed={["admin"]}><MentorAttendanceScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/students" element={<RoleRoute allowed={["admin"]}><StudentsPerMentorScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/remove" element={<RoleRoute allowed={["admin"]}><RemoveMentorScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/assign-batch" element={<RoleRoute allowed={["admin"]}><AssignBatchToMentorScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/unassign-batch" element={<RoleRoute allowed={["admin"]}><UnassignBatchFromMentorScreen /></RoleRoute>} />
          <Route path="/mentors/:mentorId/transfer-batch" element={<RoleRoute allowed={["admin"]}><TransferBatchBetweenMentorsScreen /></RoleRoute>} />

          {/* Task 3: Batches Core, Students & Masquerade (12 Screens — Admin & Mentor) */}
          <Route path="/batches" element={<RoleRoute allowed={["admin", "mentor"]}><BatchesScreen /></RoleRoute>} />
          <Route path="/batches/new" element={<RoleRoute allowed={["admin"]}><AddBatchScreen /></RoleRoute>} />
          <Route path="/batches/:batchId" element={<RoleRoute allowed={["admin", "mentor"]}><BatchInfoScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/performance" element={<RoleRoute allowed={["admin", "mentor"]}><BatchPerformanceScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/transfer" element={<RoleRoute allowed={["admin"]}><TransferBatchScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/remove" element={<RoleRoute allowed={["admin"]}><RemoveBatchScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/students" element={<RoleRoute allowed={["admin", "mentor"]}><BatchStudentsListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/students/add" element={<RoleRoute allowed={["admin"]}><AddStudentToBatchScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/students/remove" element={<RoleRoute allowed={["admin"]}><RemoveStudentFromBatchScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/students/:studentId" element={<RoleRoute allowed={["admin", "mentor"]}><StudentProfileScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/attendance" element={<RoleRoute allowed={["admin", "mentor"]}><BatchAttendanceDetailsScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/student-performance" element={<RoleRoute allowed={["admin", "mentor"]}><BatchStudentPerformanceScreen /></RoleRoute>} />

          {/* Task 4: Batch Lectures, Transcripts & Study Material (7 Screens — Admin & Mentor) */}
          <Route path="/batches/:batchId/lectures" element={<RoleRoute allowed={["admin", "mentor"]}><BatchLecturesListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/lectures/new" element={<RoleRoute allowed={["admin", "mentor"]}><ScheduleNewLectureScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/lectures/transcripts" element={<RoleRoute allowed={["admin", "mentor"]}><BatchClassTranscriptsScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/lectures/:lectureId" element={<RoleRoute allowed={["admin", "mentor"]}><LectureDetailsScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/lectures/:lectureId/transcript" element={<RoleRoute allowed={["admin", "mentor"]}><FullTranscriptViewerScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/materials" element={<RoleRoute allowed={["admin", "mentor"]}><StudyMaterialListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/materials/upload" element={<RoleRoute allowed={["admin", "mentor"]}><UploadStudyMaterialScreen /></RoleRoute>} />
          {/* Task 5: Batch Assignments & Logbooks Review (11 Screens — Admin & Mentor) */}
          <Route path="/batches/:batchId/assignments" element={<RoleRoute allowed={["admin", "mentor"]}><AssignmentsListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/assignments/new" element={<RoleRoute allowed={["admin", "mentor"]}><CreateNewAssignmentScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/assignments/:assignmentId" element={<RoleRoute allowed={["admin", "mentor"]}><AssignmentDetailsScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions" element={<RoleRoute allowed={["admin", "mentor"]}><AssignmentSubmissionsListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId" element={<RoleRoute allowed={["admin", "mentor"]}><StudentAssignmentReviewScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId/revision" element={<RoleRoute allowed={["admin", "mentor"]}><AssignmentRevisionNoteScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/logbooks" element={<RoleRoute allowed={["admin", "mentor"]}><LogbooksListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/logbooks/:studentId" element={<RoleRoute allowed={["admin", "mentor"]}><StudentLogbookMentorViewScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs" element={<RoleRoute allowed={["admin", "mentor"]}><DailyLogsListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId" element={<RoleRoute allowed={["admin", "mentor"]}><DailyLogEntryReviewScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId/revision" element={<RoleRoute allowed={["admin", "mentor"]}><LogEntryRevisionNoteScreen /></RoleRoute>} />
          {/* Task 6: Batch Inbox, Broadcasts & Telegram List (8 Screens — Admin & Mentor) */}
          <Route path="/batches/:batchId/inbox" element={<RoleRoute allowed={["admin", "mentor"]}><InboxScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/inbox/students" element={<RoleRoute allowed={["admin", "mentor"]}><InboxStudentsListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/inbox/students/:studentId" element={<RoleRoute allowed={["admin", "mentor"]}><StudentMessageScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/broadcasts" element={<RoleRoute allowed={["admin", "mentor"]}><BroadcastsScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/broadcasts/list" element={<RoleRoute allowed={["admin", "mentor"]}><BroadcastListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/broadcasts/new" element={<RoleRoute allowed={["admin", "mentor"]}><CreateNewBroadcastScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/broadcasts/telegram" element={<RoleRoute allowed={["admin", "mentor"]}><TelegramVerificationListScreen /></RoleRoute>} />
          <Route path="/batches/:batchId/broadcasts/:broadcastId" element={<RoleRoute allowed={["admin", "mentor"]}><BroadcastDetailsScreen /></RoleRoute>} />

          {/* Task 7: Student / Learner Portal (20 Screens — Student or Admin masquerade) */}
          <Route path="/student" element={<RoleRoute allowed={["student"]}><StudentDashboardScreen /></RoleRoute>} />
          <Route path="/student/lectures" element={<RoleRoute allowed={["student"]}><StudentLecturesListScreen /></RoleRoute>} />
          <Route path="/student/lectures/:lectureId" element={<RoleRoute allowed={["student"]}><StudentLectureDetailsScreen /></RoleRoute>} />
          <Route path="/student/lectures/:lectureId/transcript" element={<RoleRoute allowed={["student"]}><StudentClassTranscriptScreen /></RoleRoute>} />
          <Route path="/student/lectures/:lectureId/rate" element={<RoleRoute allowed={["student"]}><RateMentorSessionScreen /></RoleRoute>} />
          <Route path="/student/materials" element={<RoleRoute allowed={["student"]}><StudentStudyMaterialListScreen /></RoleRoute>} />
          <Route path="/student/materials/:materialId" element={<RoleRoute allowed={["student"]}><MaterialViewerDownloadScreen /></RoleRoute>} />
          <Route path="/student/assignments" element={<RoleRoute allowed={["student"]}><StudentAssignmentsListScreen /></RoleRoute>} />
          <Route path="/student/assignments/:assignmentId" element={<RoleRoute allowed={["student"]}><StudentAssignmentDetailsScreen /></RoleRoute>} />
          <Route path="/student/assignments/:assignmentId/submit" element={<RoleRoute allowed={["student"]}><SubmitAssignmentScreen /></RoleRoute>} />
          <Route path="/student/logbook" element={<RoleRoute allowed={["student"]}><StudentLogbookOverviewScreen /></RoleRoute>} />
          <Route path="/student/logbook/new" element={<RoleRoute allowed={["student"]}><CreateEditDailyLogScreen /></RoleRoute>} />
          <Route path="/student/logbook/:logId" element={<RoleRoute allowed={["student"]}><StudentLogEntryDetailsScreen /></RoleRoute>} />
          <Route path="/student/logbook/:logId/edit" element={<RoleRoute allowed={["student"]}><CreateEditDailyLogScreen /></RoleRoute>} />
          <Route path="/student/performance" element={<RoleRoute allowed={["student"]}><StudentPerformanceAttendanceScreen /></RoleRoute>} />
          <Route path="/student/performance/attendance" element={<RoleRoute allowed={["student"]}><StudentAttendanceHistoryScreen /></RoleRoute>} />
          <Route path="/student/chat" element={<RoleRoute allowed={["student"]}><StudentMentorChatScreen /></RoleRoute>} />
          <Route path="/student/announcements" element={<RoleRoute allowed={["student"]}><StudentAnnouncementsListScreen /></RoleRoute>} />
          <Route path="/student/announcements/:broadcastId" element={<RoleRoute allowed={["student"]}><AnnouncementDetailsScreen /></RoleRoute>} />
          <Route path="/student/profile" element={<RoleRoute allowed={["student"]}><StudentProfileSettingsScreen /></RoleRoute>} />
          <Route path="/student/profile/telegram" element={<RoleRoute allowed={["student"]}><TelegramVerificationScreen /></RoleRoute>} />

          <Route path="*" element={<Navigate to={roleHome} replace />} />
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


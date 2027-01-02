import React from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { DevEnvBanner } from "@/components/layout/DevEnvBanner";
import { LmsStoreProvider, useLmsStore } from "@/data/mockDb";
import { homePathForPersona, isSupervisorUser, resolveUserPersona } from "@/lib/v2Mappers";
import type { PersonaRole } from "@/types/lms";
import { AdminLoginScreen } from "@/pages/auth/AdminLoginScreen";
import { LoginScreen } from "@/pages/auth/LoginScreen";
import { MentorLoginScreen } from "@/pages/auth/MentorLoginScreen";
import { SsoCallbackScreen } from "@/pages/auth/SsoCallbackScreen";
import { AdminDashboardScreen } from "@/pages/admin/AdminDashboardScreen";
import { AdminAnalyticsScreen } from "@/pages/admin/AdminAnalyticsScreen";
import { AdminFormsListScreen } from "@/pages/admin/AdminFormsListScreen";
import { AdminFormBuilderScreen } from "@/pages/admin/AdminFormBuilderScreen";
import { PublicFormScreen } from "@/pages/public/PublicFormScreen";
import { AdminTelegramInboxScreen } from "@/pages/admin/AdminTelegramInboxScreen";
import { AdminGoogleWorkspaceScreen } from "@/pages/admin/AdminGoogleWorkspaceScreen";
import { AdminTeamTasksScreen } from "@/pages/admin/AdminTeamTasksScreen";
import { CentralScheduleScreen } from "@/pages/schedule/CentralScheduleScreen";
import { installAnalyticsListeners, trackPageView } from "@/lib/analytics";
import { installGlobalErrorListeners } from "@/lib/telemetry";
import { ChangePasswordScreen } from "@/pages/profile/ChangePasswordScreen";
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
  EditMentorScreen,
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
  BatchGroupChatScreen,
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
  StudentProfileSettingsScreen,
  TelegramVerificationScreen,
} from "@/pages/student/StudentPortalMiscScreens";

function isPathAllowedForPersona(path: string, role: PersonaRole): boolean {
  const clean = path.split("?")[0].split("#")[0];
  if (role === "admin") {
    return (
      clean === "/" ||
      clean.startsWith("/admin") ||
      clean.startsWith("/mentors") ||
      clean.startsWith("/batches") ||
      clean.startsWith("/profile")
    );
  }
  if (role === "mentor") {
    return clean.startsWith("/batches") || clean.startsWith("/profile");
  }
  return clean.startsWith("/student");
}

const RoleRoute: React.FC<{
  allowed: PersonaRole[];
  children: React.ReactElement;
  checkBatchOwnership?: boolean;
}> = ({ allowed, children, checkBatchOwnership = false }) => {
  const { persona, masqueradeStudentId, masqueradeMentorId, authUser, batches, isMockMode } = useLmsStore();
  const location = useLocation();
  const effectiveRole: PersonaRole = masqueradeStudentId
    ? "student"
    : masqueradeMentorId
    ? "mentor"
    : persona;
  if (!allowed.includes(effectiveRole)) {
    return <Navigate to={homePathForPersona(effectiveRole)} replace />;
  }
  // Prevent mentors from accessing another mentor's batch by changing :batchId in the URL
  if (checkBatchOwnership && effectiveRole === "mentor") {
    const isSupervisor = !isMockMode && isSupervisorUser(authUser);
    if (!isSupervisor) {
      const match = location.pathname.match(/^\/batches\/([^/]+)/);
      const batchId = match && match[1] !== "new" ? match[1] : undefined;
      if (batchId && authUser?.id) {
        const targetBatch = batches.find((b) => b.id === batchId);
        if (targetBatch && targetBatch.mentorId !== authUser.id) {
          return <Navigate to="/batches" replace />;
        }
      }
    }
  }
  return children;
};

const KNOWN_APP_PREFIXES = ["/admin", "/mentors", "/batches", "/student"];

const UnauthRedirect: React.FC = () => {
  const location = useLocation();
  const { lastLogoutTarget } = useLmsStore();
  const isKnownAppRoute =
    location.pathname === "/" ||
    KNOWN_APP_PREFIXES.some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`));

  if (!isKnownAppRoute) {
    return <Navigate to="/login" replace />;
  }

  if (location.pathname === "/") {
    return <Navigate to={lastLogoutTarget} replace />;
  }

  const isAdminPath =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/mentors");
  const isMentorPath = location.pathname.startsWith("/batches");
  const targetLogin = isAdminPath
    ? "/admin/login"
    : isMentorPath
    ? "/mentor/login"
    : "/login";
  const redirect = `?redirect=${encodeURIComponent(location.pathname + location.search)}`;
  return <Navigate to={`${targetLogin}${redirect}`} replace />;
};

const NotFoundScreen: React.FC<{ homePath: string }> = ({ homePath }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
    <p className="text-5xl font-bold text-slate-300">404</p>
    <h1 className="text-xl font-semibold text-slate-900">Page not found</h1>
    <p className="text-sm text-slate-500 max-w-sm">
      The link you followed doesn't match any screen in Unisole LMS.
    </p>
    <Link
      to={homePath}
      className="mt-2 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
    >
      Go back home
    </Link>
  </div>
);

const AppRoutes: React.FC = () => {
  const {
    isMockMode,
    authUser,
    authLoading,
    persona,
    masqueradeStudentId,
    masqueradeMentorId,
    handleLoginSuccess,
  } = useLmsStore();
  const location = useLocation();
  const navigate = useNavigate();

  const finishLogin = (
    user: Parameters<typeof handleLoginSuccess>[0],
    token: string,
    refreshToken: string | undefined,
    portal: "student" | "staff"
  ) => {
    const resolvedRole = portal === "student" ? "student" : resolveUserPersona(user);
    handleLoginSuccess(user, token, refreshToken, portal);
    const params = new URLSearchParams(location.search);
    const rawRedirect = params.get("redirect");
    if (
      rawRedirect &&
      rawRedirect.startsWith("/") &&
      !rawRedirect.startsWith("//") &&
      isPathAllowedForPersona(rawRedirect, resolvedRole)
    ) {
      navigate(rawRedirect, { replace: true });
    } else {
      navigate(homePathForPersona(resolvedRole), { replace: true });
    }
  };

  if (!isMockMode && location.pathname === "/sso") {
    return <SsoCallbackScreen />;
  }

  // Public form filler works regardless of login state
  if (location.pathname.startsWith("/f/")) {
    return (
      <Routes>
        <Route path="/f/:slug" element={<PublicFormScreen />} />
      </Routes>
    );
  }

  if (!isMockMode && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Connecting to Unisole Engine API...
      </div>
    );
  }

  if (!authUser) {
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <LoginScreen
              onSuccess={(user, token, refreshToken) =>
                finishLogin(user, token, refreshToken, "student")
              }
            />
          }
        />
        <Route
          path="/admin/login"
          element={
            <AdminLoginScreen
              onSuccess={(user, token, refreshToken) =>
                finishLogin(user, token, refreshToken, "staff")
              }
            />
          }
        />
        <Route path="/mentor" element={<Navigate to="/mentor/login" replace />} />
        <Route path="/mentor/login" element={
            <MentorLoginScreen
              onSuccess={(user, token, refreshToken) =>
                finishLogin(user, token, refreshToken, "staff")
              }
            />
          }
        />
        <Route path="/sso" element={<SsoCallbackScreen />} />
        <Route path="*" element={<UnauthRedirect />} />
      </Routes>
    );
  }

  const effectiveRole: PersonaRole = masqueradeStudentId
    ? "student"
    : masqueradeMentorId
    ? "mentor"
    : persona;
  const roleHome = homePathForPersona(effectiveRole);

  return (
    <Routes>
      <Route path="/login" element={<Navigate to={roleHome} replace />} />
      <Route path="/admin/login" element={<Navigate to={roleHome} replace />} />
      <Route path="/mentor" element={<Navigate to={roleHome} replace />} />
      <Route path="/mentor/login" element={<Navigate to={roleHome} replace />} />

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
        <Route
          path="/admin/telegram"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminTelegramInboxScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminAnalyticsScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/analytics/observability"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminAnalyticsScreen initialTab="logs" />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/analytics/activity"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminAnalyticsScreen initialTab="people" />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/forms"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminFormsListScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/forms/:slug"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminFormBuilderScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/google-workspace"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminGoogleWorkspaceScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/tasks"
          element={
            <RoleRoute allowed={["admin"]}>
              <AdminTeamTasksScreen />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/calendar"
          element={
            <RoleRoute allowed={["admin"]}>
              <CentralScheduleScreen />
            </RoleRoute>
          }
        />

        {/* Mentor Management (Admin only) */}
        <Route path="/mentors" element={<RoleRoute allowed={["admin"]}><MentorManagementScreen /></RoleRoute>} />
        <Route path="/mentors/new" element={<RoleRoute allowed={["admin"]}><AddMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId" element={<RoleRoute allowed={["admin"]}><MentorDetailsScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/performance" element={<RoleRoute allowed={["admin"]}><MentorPerformanceScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/performance/student-rating" element={<RoleRoute allowed={["admin"]}><MentorStudentRatingScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/performance/ai-rating" element={<RoleRoute allowed={["admin"]}><MentorAIRatingScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/batches" element={<RoleRoute allowed={["admin"]}><MentorBatchesListScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/attendance" element={<RoleRoute allowed={["admin"]}><MentorAttendanceScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/students" element={<RoleRoute allowed={["admin"]}><StudentsPerMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/edit" element={<RoleRoute allowed={["admin"]}><EditMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/remove" element={<RoleRoute allowed={["admin"]}><RemoveMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/assign-batch" element={<RoleRoute allowed={["admin"]}><AssignBatchToMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/unassign-batch" element={<RoleRoute allowed={["admin"]}><UnassignBatchFromMentorScreen /></RoleRoute>} />
        <Route path="/mentors/:mentorId/transfer-batch" element={<RoleRoute allowed={["admin"]}><TransferBatchBetweenMentorsScreen /></RoleRoute>} />

        {/* Batches Core, Students & Masquerade */}
        <Route path="/batches" element={<RoleRoute allowed={["admin", "mentor"]}><BatchesScreen /></RoleRoute>} />
        <Route path="/batches/schedule" element={<RoleRoute allowed={["admin", "mentor"]}><CentralScheduleScreen /></RoleRoute>} />
        <Route path="/batches/new" element={<RoleRoute allowed={["admin"]}><AddBatchScreen /></RoleRoute>} />
        <Route path="/batches/:batchId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchInfoScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/performance" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchPerformanceScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/transfer" element={<RoleRoute allowed={["admin"]}><TransferBatchScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/remove" element={<RoleRoute allowed={["admin"]}><RemoveBatchScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/students" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchStudentsListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/students/add" element={<RoleRoute allowed={["admin"]}><AddStudentToBatchScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/students/remove" element={<RoleRoute allowed={["admin"]}><RemoveStudentFromBatchScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/students/:studentId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><StudentProfileScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/attendance" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchAttendanceDetailsScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/student-performance" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchStudentPerformanceScreen /></RoleRoute>} />

        {/* Batch Lectures, Transcripts & Study Material */}
        <Route path="/batches/:batchId/lectures" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchLecturesListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/lectures/new" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><ScheduleNewLectureScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/lectures/transcripts" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchClassTranscriptsScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/lectures/:lectureId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><LectureDetailsScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/lectures/:lectureId/transcript" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><FullTranscriptViewerScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/materials" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><StudyMaterialListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/materials/upload" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><UploadStudyMaterialScreen /></RoleRoute>} />

        {/* Batch Assignments & Logbooks Review */}
        <Route path="/batches/:batchId/assignments" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><AssignmentsListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/assignments/new" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><CreateNewAssignmentScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/assignments/:assignmentId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><AssignmentDetailsScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/assignments/:assignmentId/submissions" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><AssignmentSubmissionsListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><StudentAssignmentReviewScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/assignments/:assignmentId/submissions/:submissionId/revision" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><AssignmentRevisionNoteScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/logbooks" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><LogbooksListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/logbooks/:studentId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><StudentLogbookMentorViewScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/logbooks/:studentId/logs" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><DailyLogsListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><DailyLogEntryReviewScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/logbooks/:studentId/logs/:logId/revision" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><LogEntryRevisionNoteScreen /></RoleRoute>} />

        {/* Batch Inbox, Broadcasts & Telegram List */}
        <Route path="/batches/:batchId/inbox" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><InboxScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/inbox/group" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BatchGroupChatScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/inbox/students" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><InboxStudentsListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/inbox/students/:studentId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><StudentMessageScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/broadcasts" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BroadcastsScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/broadcasts/list" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BroadcastListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/broadcasts/new" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><CreateNewBroadcastScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/broadcasts/telegram" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><TelegramVerificationListScreen /></RoleRoute>} />
        <Route path="/batches/:batchId/broadcasts/:broadcastId" element={<RoleRoute allowed={["admin", "mentor"]} checkBatchOwnership><BroadcastDetailsScreen /></RoleRoute>} />

        {/* Shared Staff Profile / Password */}
        <Route path="/profile/password" element={<RoleRoute allowed={["admin", "mentor"]}><ChangePasswordScreen /></RoleRoute>} />

        {/* Student / Learner Portal */}
        <Route path="/student" element={<RoleRoute allowed={["student"]}><StudentDashboardScreen /></RoleRoute>} />
        <Route path="/student/schedule" element={<RoleRoute allowed={["student"]}><CentralScheduleScreen /></RoleRoute>} />
        <Route path="/student/lectures" element={<RoleRoute allowed={["student"]}><StudentLecturesListScreen /></RoleRoute>} />
        <Route path="/student/lectures/:lectureId" element={<RoleRoute allowed={["student"]}><StudentLectureDetailsScreen /></RoleRoute>} />
        <Route path="/student/lectures/:lectureId/transcript" element={<Navigate to="/student/lectures" replace />} />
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
        <Route path="/student/attendance" element={<RoleRoute allowed={["student"]}><StudentAttendanceHistoryScreen /></RoleRoute>} />
        <Route path="/student/performance" element={<Navigate to="/student" replace />} />
        <Route path="/student/performance/attendance" element={<Navigate to="/student/attendance" replace />} />
        <Route path="/student/chat" element={<RoleRoute allowed={["student"]}><StudentMentorChatScreen /></RoleRoute>} />
        <Route path="/student/announcements" element={<RoleRoute allowed={["student"]}><StudentAnnouncementsListScreen /></RoleRoute>} />
        <Route path="/student/announcements/:broadcastId" element={<RoleRoute allowed={["student"]}><AnnouncementDetailsScreen /></RoleRoute>} />
        <Route path="/student/profile" element={<RoleRoute allowed={["student"]}><StudentProfileSettingsScreen /></RoleRoute>} />
        <Route path="/student/profile/telegram" element={<RoleRoute allowed={["student"]}><TelegramVerificationScreen /></RoleRoute>} />

        <Route path="*" element={<NotFoundScreen homePath={roleHome} />} />
      </Route>
    </Routes>
  );
};

const AnalyticsTracker: React.FC = () => {
  const location = useLocation();
  const { authUser } = useLmsStore();
  React.useEffect(() => installAnalyticsListeners(), []);
  React.useEffect(() => installGlobalErrorListeners(), []);
  React.useEffect(() => {
    if (authUser) {
      trackPageView(location.pathname);
    }
  }, [authUser, location.pathname]);
  return null;
};

export const App: React.FC = () => (
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <LmsStoreProvider>
      <AnalyticsTracker />
      {import.meta.env.DEV && <DevEnvBanner />}
      <AppRoutes />
    </LmsStoreProvider>
  </BrowserRouter>
);

export default App;

import React, { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  CalendarCheck,
  Eye,
  KeyRound,
  Layers,
  Loader2,
  MinusCircle,
  Pencil,
  PlusCircle,
  Users,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { MentorCredentialsModal } from "@/components/mentors/MentorCredentialsModal";
import { useLmsStore } from "@/data/mockDb";
import type { MentorCredentials } from "@/types/lms";

export const MentorDetailsScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { mentors, batches, students, generateMentorCredentials, startMentorMasquerade, persona } =
    useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);

  const [credentials, setCredentials] = useState<MentorCredentials | null>(null);
  const [generating, setGenerating] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [credError, setCredError] = useState("");

  useEffect(() => {
    const incoming = (location.state as { credentials?: MentorCredentials } | null)?.credentials;
    if (incoming) {
      setCredentials(incoming);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  if (!mentor) {
    return (
      <div className="space-y-4">
        <BackLink to="/mentors" label="Back to Mentor Management" />
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Mentor not found.
        </div>
      </div>
    );
  }

  const assignedBatches = batches.filter((b) => b.mentorId === mentor.id);
  const assignedBatchIds = new Set(assignedBatches.map((b) => b.id));
  const mentorStudentsCount = students.filter((s) => assignedBatchIds.has(s.batchId)).length;
  const subtitleParts = [mentor.specialization, mentor.email, mentor.phone].filter(Boolean);

  const handleGenerate = async () => {
    setGenerating(true);
    setCredError("");
    try {
      const creds = await generateMentorCredentials(mentor.id);
      setConfirmReset(false);
      setCredentials(creds);
    } catch (err: any) {
      setCredError(err?.message || "Failed to generate login credentials.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackLink to="/mentors" label="Back to Mentor Management" />
      <PageHeader
        title={mentor.name}
        subtitle={subtitleParts.join(" · ")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={
                mentor.hasLogin
                  ? mentor.mustChangePassword
                    ? "Temp Password"
                    : "Login Ready"
                  : "No Login"
              }
              tone={
                mentor.hasLogin
                  ? mentor.mustChangePassword
                    ? "warning"
                    : "info"
                  : "neutral"
              }
            />
            <StatusBadge
              label={mentor.status}
              tone={mentor.status === "active" ? "success" : "neutral"}
            />
            {persona === "admin" && (
              <button
                type="button"
                onClick={() => {
                  startMentorMasquerade(mentor.id, `/mentors/${mentor.id}`);
                  navigate("/batches");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Eye className="h-3.5 w-3.5" />
                Masquerade as Mentor
              </button>
            )}
            <button
              type="button"
              disabled={generating}
              onClick={() => {
                if (mentor.hasLogin) {
                  setConfirmReset(true);
                } else {
                  void handleGenerate();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5" />
              )}
              {mentor.hasLogin ? "Reset Password" : "Generate Login"}
            </button>
            <Link
              to={`/mentors/${mentor.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Mentor
            </Link>
          </div>
        }
      />

      {credError && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {credError}
        </p>
      )}

      {confirmReset && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span>
            Resetting password for <strong>{mentor.name}</strong> will immediately invalidate their
            current password and generate a new temporary password.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Reset
            </button>
          </div>
        </div>
      )}

      {credentials && (
        <MentorCredentialsModal
          mentorName={mentor.name}
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      )}

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Insights &amp; Views
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EntityNavCard
            to={`/mentors/${mentor.id}/performance`}
            title="Mentor Performance"
            description="Student feedback ratings and AI transcript evaluation."
            meta={`Student ${mentor.studentRating !== null ? `${mentor.studentRating}★` : "Not rated"} · AI ${mentor.aiRating !== null ? `${mentor.aiRating}★` : "Pending"}`}
            icon={<BarChart3 className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/mentors/${mentor.id}/batches`}
            title="Mentor Batches List"
            description="All cohorts currently assigned to this mentor."
            meta={`${assignedBatches.length} assigned ${assignedBatches.length === 1 ? "batch" : "batches"}`}
            icon={<Layers className="h-5 w-5" />}
            accent="green"
          />
          <EntityNavCard
            to={`/mentors/${mentor.id}/attendance`}
            title="Mentor Attendance"
            description="Live session punctuality and attendance history."
            meta={
              mentor.attendanceRate !== null
                ? `${mentor.attendanceRate}% overall attendance`
                : "Attendance tracking pending"
            }
            icon={<CalendarCheck className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/mentors/${mentor.id}/students`}
            title="Students per Mentor Breakdown"
            description="Learners grouped across this mentor's assigned batches."
            meta={`${mentorStudentsCount} active ${mentorStudentsCount === 1 ? "learner" : "learners"}`}
            icon={<Users className="h-5 w-5" />}
            accent="green"
          />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Mentor ↔ Batch Assignment (Single Source of Truth)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <EntityNavCard
            to={`/mentors/${mentor.id}/assign-batch`}
            title="Assign Batch"
            description="Assign a batch to this mentor."
            meta="Quick assignment"
            icon={<PlusCircle className="h-5 w-5" />}
            accent="orange"
          />
          <EntityNavCard
            to={`/mentors/${mentor.id}/unassign-batch`}
            title="Unassign Batch"
            description="Remove a batch from this mentor."
            meta={`${assignedBatches.length} eligible`}
            icon={<MinusCircle className="h-5 w-5" />}
            accent="orange"
          />
          <EntityNavCard
            to={`/mentors/${mentor.id}/transfer-batch`}
            title="Transfer Batch"
            description="Move a batch to another mentor."
            meta="Zero-gap handoff"
            icon={<ArrowLeftRight className="h-5 w-5" />}
            accent="orange"
          />
        </div>
      </div>
    </div>
  );
};

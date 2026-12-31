import React from "react";
import {
  ArrowLeftRight,
  BarChart3,
  CalendarCheck,
  Layers,
  MinusCircle,
  PlusCircle,
  Trash2,
  Users,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const MentorDetailsScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, students } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);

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

  return (
    <div className="space-y-6">
      <BackLink to="/mentors" label="Back to Mentor Management" />
      <PageHeader
        title={mentor.name}
        subtitle={subtitleParts.join(" · ")}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge
              label={mentor.status}
              tone={mentor.status === "active" ? "success" : "neutral"}
            />
            <Link
              to={`/mentors/${mentor.id}/remove`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Mentor
            </Link>
          </div>
        }
      />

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

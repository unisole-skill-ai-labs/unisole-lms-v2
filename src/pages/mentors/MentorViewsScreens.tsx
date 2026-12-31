import React from "react";
import { Link, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA } from "@/lib/v2Api";

export const MentorBatchesListScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const assigned = batches.filter((b) => b.mentorId === mentor.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Mentor Batches List"
        subtitle={`Cohorts currently assigned to ${mentor.name}.`}
        actions={
          <Link
            to={`/mentors/${mentor.id}/assign-batch`}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Assign Batch
          </Link>
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {assigned.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No batches assigned to this mentor yet.
          </div>
        ) : (
          assigned.map((batch) => (
            <Link
              key={batch.id}
              to={`/batches/${batch.id}`}
              className="flex items-center justify-between px-5 py-4 hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{batch.name}</p>
                <p className="text-xs text-slate-500">
                  {batch.code} · {batch.schedule}
                </p>
              </div>
              <StatusBadge label={batch.status} tone="success" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const MentorAttendanceScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const sessions = USE_MOCK_DATA
    ? [
        { id: "s1", date: "2026-12-28", topic: "Python Functions & Scope", duration: "75 mins", status: "Present" },
        { id: "s2", date: "2026-12-26", topic: "Lists, Dicts & Comprehensions", duration: "72 mins", status: "Present" },
        { id: "s3", date: "2026-12-24", topic: "Control Flow & Loops", duration: "70 mins", status: "Present" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Mentor Attendance"
        subtitle={
          mentor.attendanceRate !== null
            ? `${mentor.name} · ${mentor.attendanceRate}% overall attendance`
            : `${mentor.name} · Live session attendance tracking`
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {sessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No live session attendance logs recorded yet.
          </div>
        ) : (
          sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{s.topic}</p>
                <p className="text-xs text-slate-500">
                  {s.date} · {s.duration}
                </p>
              </div>
              <StatusBadge label={s.status} tone="success" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const StudentsPerMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, students } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const assignedBatches = batches.filter((b) => b.mentorId === mentor.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Students per Mentor Breakdown"
        subtitle={`Learners grouped by ${mentor.name}'s assigned batches.`}
      />

      {assignedBatches.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No batches assigned to this mentor.
        </div>
      ) : (
        <div className="space-y-4">
          {assignedBatches.map((batch) => {
            const batchStudents = students.filter((s) => s.batchId === batch.id);
            return (
              <div key={batch.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <p className="text-sm font-semibold text-slate-900">{batch.name}</p>
                  <StatusBadge
                    label={`${batchStudents.length} ${batchStudents.length === 1 ? "student" : "students"}`}
                    tone="info"
                  />
                </div>
                <div className="divide-y divide-slate-100">
                  {batchStudents.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      No students enrolled in this batch yet.
                    </div>
                  ) : (
                    batchStudents.map((stu) => (
                      <Link
                        key={stu.id}
                        to={`/batches/${batch.id}/students/${stu.id}`}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{stu.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {stu.rollNumber} · {stu.collegeName}
                          </p>
                        </div>
                        <StatusBadge
                          label={
                            stu.attendanceRate !== null
                              ? `${stu.attendanceRate}% att.`
                              : `${stu.logbookHours}h logged`
                          }
                          tone={stu.attendanceRate !== null ? "success" : "info"}
                        />
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const RemoveMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, removeMentor } = useLmsStore();
  const navigate = useNavigate();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const affected = batches.filter((b) => b.mentorId === mentor.id);

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader title="Remove Mentor" subtitle="Confirm mentor deactivation." />

      <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
        <p className="text-sm text-slate-700">
          Are you sure you want to deactivate <strong>{mentor.name}</strong>?{" "}
          {affected.length > 0 && (
            <span>
              Their {affected.length} assigned {affected.length === 1 ? "batch" : "batches"} will automatically become unassigned.
            </span>
          )}
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/mentors/${mentor.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={() => {
              removeMentor(mentor.id);
              navigate("/mentors");
            }}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Confirm Remove
          </button>
        </div>
      </div>
    </div>
  );
};

export const AssignBatchToMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, assignBatchToMentor } = useLmsStore();
  const navigate = useNavigate();
  const mentor = mentors.find((m) => m.id === mentorId);
  const eligible = batches
    .filter((b) => b.mentorId !== mentorId)
    .sort((a, b) => Number(Boolean(a.mentorId)) - Number(Boolean(b.mentorId)));
  const [selectedBatchId, setSelectedBatchId] = useState(eligible[0]?.id || "");
  const effectiveBatchId = eligible.some((b) => b.id === selectedBatchId)
    ? selectedBatchId
    : eligible[0]?.id || "";

  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader title="Assign Batch to Mentor" subtitle={`Assign a batch to ${mentor.name}.`} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!effectiveBatchId) return;
          assignBatchToMentor(effectiveBatchId, mentor.id);
          navigate(`/mentors/${mentor.id}/batches`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="assign-batch-select" className="block text-xs font-semibold text-slate-700">
            Select Batch *
          </label>
          <select
            id="assign-batch-select"
            value={effectiveBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {eligible.length === 0 ? (
              <option value="">All batches already assigned to {mentor.name}</option>
            ) : (
              eligible.map((b) => {
                const currentOwner =
                  b.mentorName || mentors.find((m) => m.id === b.mentorId)?.name || "Unassigned";
                return (
                  <option key={b.id} value={b.id}>
                    {b.name} — {currentOwner}
                  </option>
                );
              })
            )}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/mentors/${mentor.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!effectiveBatchId}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-indigo-700"
          >
            Assign Batch
          </button>
        </div>
      </form>
    </div>
  );
};

export const UnassignBatchFromMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, unassignBatchFromMentor } = useLmsStore();
  const navigate = useNavigate();
  const mentor = mentors.find((m) => m.id === mentorId);
  const assigned = batches.filter((b) => b.mentorId === mentorId);
  const [selectedBatchId, setSelectedBatchId] = useState(assigned[0]?.id || "");
  const effectiveBatchId = assigned.some((b) => b.id === selectedBatchId)
    ? selectedBatchId
    : assigned[0]?.id || "";

  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Unassign Batch from Mentor"
        subtitle={`Remove batch ownership from ${mentor.name}.`}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!effectiveBatchId) return;
          unassignBatchFromMentor(effectiveBatchId);
          navigate(`/mentors/${mentor.id}/batches`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="unassign-batch-select" className="block text-xs font-semibold text-slate-700">
            Select Assigned Batch *
          </label>
          <select
            id="unassign-batch-select"
            value={effectiveBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {assigned.length === 0 ? (
              <option value="">No batches assigned</option>
            ) : (
              assigned.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/mentors/${mentor.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!effectiveBatchId}
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-amber-700"
          >
            Unassign Batch
          </button>
        </div>
      </form>
    </div>
  );
};

export const TransferBatchBetweenMentorsScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, transferBatchBetweenMentors } = useLmsStore();
  const navigate = useNavigate();
  const mentor = mentors.find((m) => m.id === mentorId);
  const assigned = batches.filter((b) => b.mentorId === mentorId);
  const otherMentors = mentors.filter((m) => m.id !== mentorId);

  const [selectedBatchId, setSelectedBatchId] = useState(assigned[0]?.id || "");
  const [targetMentorId, setTargetMentorId] = useState(otherMentors[0]?.id || "");
  const effectiveBatchId = assigned.some((b) => b.id === selectedBatchId)
    ? selectedBatchId
    : assigned[0]?.id || "";
  const effectiveTargetId = otherMentors.some((m) => m.id === targetMentorId)
    ? targetMentorId
    : otherMentors[0]?.id || "";

  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Transfer Batch Between Mentors"
        subtitle={`Hand off a batch from ${mentor.name} to another mentor.`}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!effectiveBatchId || !effectiveTargetId) return;
          transferBatchBetweenMentors(effectiveBatchId, effectiveTargetId);
          navigate(`/mentors/${effectiveTargetId}/batches`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="transfer-batch-select" className="block text-xs font-semibold text-slate-700">
            Batch to Transfer *
          </label>
          <select
            id="transfer-batch-select"
            value={effectiveBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {assigned.length === 0 ? (
              <option value="">No batches assigned</option>
            ) : (
              assigned.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="transfer-target-mentor" className="block text-xs font-semibold text-slate-700">
            Target Mentor *
          </label>
          <select
            id="transfer-target-mentor"
            value={effectiveTargetId}
            onChange={(e) => setTargetMentorId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {otherMentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.specialization}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/mentors/${mentor.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!effectiveBatchId || !effectiveTargetId}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-indigo-700"
          >
            Transfer Batch
          </button>
        </div>
      </form>
    </div>
  );
};

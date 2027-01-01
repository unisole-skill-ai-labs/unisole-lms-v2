import React, { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader } from "@/components/ui/Primitives";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useLmsStore } from "@/data/mockDb";

export const EditMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, updateMentor } = useLmsStore();
  const navigate = useNavigate();
  const mentor = mentors.find((m) => m.id === mentorId);

  const [name, setName] = useState(mentor?.name || "");
  const [email, setEmail] = useState(mentor?.email || "");
  const [phone, setPhone] = useState(
    mentor?.phone && !mentor.phone.startsWith("mnt_") ? mentor.phone : ""
  );
  const [specialization, setSpecialization] = useState(mentor?.specialization || "");
  const [status, setStatus] = useState<"active" | "inactive">(mentor?.status || "active");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Mentor name is required.");
      return;
    }
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^\+[1-9]\d{6,14}$/.test(trimmedPhone)) {
      setErrorMsg("Enter a valid phone number with country code (e.g. +919816012345).");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      await updateMentor(mentor.id, {
        name: name.trim(),
        email: email.trim(),
        phone: trimmedPhone,
        specialization: specialization.trim() || "General Mentorship",
        status,
      });
      navigate(`/mentors/${mentor.id}`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to update mentor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Edit Mentor"
        subtitle="Update mentor profile details, contact info, or active status."
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div>
          <label htmlFor="edit-mentor-name" className="block text-xs font-semibold text-slate-700">
            Full Name *
          </label>
          <input
            id="edit-mentor-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Meera Kashyap"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="edit-mentor-email" className="block text-xs font-semibold text-slate-700">
            Email
          </label>
          <input
            id="edit-mentor-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="meera@unisole.org"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="edit-mentor-phone" className="block text-xs font-semibold text-slate-700">
            Phone (optional)
          </label>
          <PhoneInput id="edit-mentor-phone" value={phone} onChange={setPhone} />
        </div>
        <div>
          <label
            htmlFor="edit-mentor-specialization"
            className="block text-xs font-semibold text-slate-700"
          >
            Specialization
          </label>
          <input
            id="edit-mentor-specialization"
            name="specialization"
            type="text"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            placeholder="e.g. Python & GenAI Engineering"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="edit-mentor-status" className="block text-xs font-semibold text-slate-700">
            Status
          </label>
          <select
            id="edit-mentor-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          {mentor.status === "active" && status === "inactive" && (
            <p className="mt-1 text-[11px] text-amber-700">
              Setting status to inactive will automatically unassign this mentor&apos;s batches.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
          <Link
            to={`/mentors/${mentor.id}/remove`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Mentor
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              to={`/mentors/${mentor.id}`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export const RemoveMentorScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors, batches, removeMentor } = useLmsStore();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const affected = batches.filter((b) => b.mentorId === mentor.id);

  const handleConfirm = async () => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await removeMentor(mentor.id);
      navigate("/mentors");
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to remove mentor.");
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader title="Remove Mentor" subtitle="Confirm mentor deactivation." />

      <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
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
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {submitting ? "Removing..." : "Confirm Remove"}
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

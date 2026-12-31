import React, { useMemo, useState } from "react";
import { ChevronRight, Plus, Search, Star, UserCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useLmsStore } from "@/data/mockDb";

export const MentorManagementScreen: React.FC = () => {
  const { mentors, batches } = useLmsStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("active");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.specialization.toLowerCase().includes(q)
      );
    });
  }, [mentors, query, statusFilter]);

  return (
    <div className="space-y-6">
      <BackLink to="/" label="Back to Admin Dashboard" />
      <PageHeader
        title="Mentor Management"
        subtitle="Single source of truth for mentor profiles and mentor↔batch assignments."
        actions={
          <Link
            to="/mentors/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Mentor
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="mentor-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mentors by name, email, or specialization..."
            aria-label="Search mentors"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 self-start sm:self-auto">
          {(["all", "active", "inactive"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                statusFilter === st
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {mentors.length === 0 ? "No mentors onboarded yet." : "No mentors match your search."}
          </div>
        ) : (
          filtered.map((mentor) => {
            const assignedCount = batches.filter((b) => b.mentorId === mentor.id).length;
            const subtitleParts = [mentor.specialization, mentor.email || mentor.phone].filter(Boolean);
            return (
              <Link
                key={mentor.id}
                to={`/mentors/${mentor.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{mentor.name}</p>
                      <StatusBadge
                        label={mentor.status}
                        tone={mentor.status === "active" ? "success" : "neutral"}
                      />
                      {mentor.hasLogin === false && (
                        <StatusBadge label="No Login" tone="warning" />
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {subtitleParts.join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {mentor.studentRating !== null && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {mentor.studentRating}
                    </span>
                  )}
                  <span className="hidden sm:inline-flex text-xs font-medium text-slate-500">
                    {assignedCount} {assignedCount === 1 ? "batch" : "batches"}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export const AddMentorScreen: React.FC = () => {
  const { addMentor } = useLmsStore();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [generateCredentials, setGenerateCredentials] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^\+[1-9]\d{6,14}$/.test(trimmedPhone)) {
      setErrorMsg("Enter a valid phone number with country code (e.g. +919816012345).");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      const { mentor, credentials } = await addMentor({
        name,
        email,
        phone: trimmedPhone,
        specialization: specialization || "General Mentorship",
        generateCredentials,
      });
      navigate(`/mentors/${mentor.id}`, {
        state: credentials ? { credentials } : undefined,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to create mentor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to="/mentors" label="Back to Mentor Management" />
      <PageHeader
        title="Add Mentor"
        subtitle="Onboard a mentor profile and assign cohorts from their detail screen."
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div>
          <label htmlFor="mentor-name" className="block text-xs font-semibold text-slate-700">
            Full Name *
          </label>
          <input
            id="mentor-name"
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
          <label htmlFor="mentor-email" className="block text-xs font-semibold text-slate-700">
            Email *
          </label>
          <input
            id="mentor-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="meera@unisole.org"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="mentor-phone" className="block text-xs font-semibold text-slate-700">
            Phone (optional)
          </label>
          <PhoneInput id="mentor-phone" value={phone} onChange={setPhone} />
        </div>
        <div>
          <label
            htmlFor="mentor-specialization"
            className="block text-xs font-semibold text-slate-700"
          >
            Specialization
          </label>
          <input
            id="mentor-specialization"
            name="specialization"
            type="text"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            placeholder="e.g. Python & GenAI Engineering"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={generateCredentials}
            onChange={(e) => setGenerateCredentials(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 shrink-0"
          />
          <span>
            <strong className="text-slate-900">Generate login credentials immediately</strong>
            <br />
            Creates a unique username &amp; temporary password ready to copy and share.
          </span>
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to="/mentors"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Mentor"}
          </button>
        </div>
      </form>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import { ChevronRight, Eye, FlaskConical, Plus, Search, Trash2, User, X } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";

export const BatchStudentsListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, persona, syncBatchRoster } = useLmsStore();
  const [query, setQuery] = useState("");
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testName, setTestName] = useState("Test Learner");
  const [testPhone, setTestPhone] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [testSubmitting, setTestSubmitting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [testSuccess, setTestSuccess] = useState<string | null>(null);
  const batch = batches.find((b) => b.id === batchId);
  const isAdmin = persona === "admin";

  const handleAddTestLearner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId || testSubmitting) return;
    const digits = testPhone.replace(/\D/g, "");
    const tail = digits.length > 10 ? digits.slice(-10) : digits;
    if (!/^\d{10}$/.test(tail)) {
      setTestError("Enter a valid 10-digit mobile number for testing.");
      return;
    }
    setTestSubmitting(true);
    setTestError(null);
    setTestSuccess(null);
    try {
      if (USE_MOCK_DATA) {
        setTestSuccess(
          `Mock preview: Test Learner "${testName.trim() || "Test Learner"}" (+91 ${tail}) ready for this batch.`
        );
      } else {
        const res = await v2Api.addTestLearnerToBatch(batchId, {
          name: testName.trim() || "Test Learner",
          phone: tail,
          email: testEmail.trim() || null,
        });
        await syncBatchRoster(batchId);
        setTestSuccess(
          res.isReused
            ? `Existing Test Learner (${res.student.name}) added to this batch! ${res.loginHint}`
            : `Test Learner created & added to this batch! ${res.loginHint}`
        );
      }
      setTestPhone("");
      setTestEmail("");
    } catch (err: any) {
      setTestError(err?.message || "Failed to add test learner.");
    } finally {
      setTestSubmitting(false);
    }
  };

  useEffect(() => {
    if (!USE_MOCK_DATA && batchId) {
      void syncBatchRoster(batchId);
    }
  }, [batchId, syncBatchRoster]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (s.batchId !== batchId) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.collegeName.toLowerCase().includes(q)
      );
    });
  }, [students, batchId, query]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Students List"
        subtitle={`${batch.name} · ${list.length} ${list.length === 1 ? "learner" : "learners"}`}
        actions={
          isAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTestError(null);
                  setTestSuccess(null);
                  setTestModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                + Test Learner
              </button>
              <Link
                to={`/batches/${batch.id}/students/remove`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Student
              </Link>
              <Link
                to={`/batches/${batch.id}/students/add`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Student
              </Link>
            </div>
          ) : undefined
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
        <input
          id="batch-students-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students by name, roll number, or college..."
          aria-label="Search students"
          className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-400"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <User className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No students in this batch</p>
            <p className="text-xs text-slate-500">Try a different search query.</p>
          </div>
        ) : (
          list.map((stu) => (
            <Link
              key={stu.id}
              to={`/batches/${batch.id}/students/${stu.id}`}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-4 sm:px-5 transition-all hover:bg-slate-50 active:scale-[0.995]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700 border border-emerald-100">
                  {stu.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || "")
                    .join("") || "S"}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{stu.name}</p>
                    {stu.isTestLearner && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                        <FlaskConical className="h-2.5 w-2.5" />
                        TEST
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                      {stu.rollNumber}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">{stu.collegeName}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 pl-[54px] sm:pl-0 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    label={stu.attendanceRate !== null ? `Att ${stu.attendanceRate}%` : "Att —"}
                    tone="violet"
                  />
                  <StatusBadge
                    label={stu.assignmentScoreAvg !== null ? `Score ${stu.assignmentScoreAvg}%` : "Score —"}
                    tone="info"
                  />
                  <StatusBadge label={`${stu.logbookHours}h`} tone="success" />
                  <StatusBadge
                    label={stu.telegramVerified ? "TG Linked" : "TG Pending"}
                    tone={stu.telegramVerified ? "success" : "warning"}
                  />
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Admin-only Add Test Learner Modal */}
      {isAdmin && testModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-test-learner-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="add-test-learner-title" className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-amber-600" />
                  Add Test Learner
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Admin-only · Tagged clearly as <strong>TEST</strong> for OTP &amp; Telegram testing in {batch.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddTestLearner} className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Name
                </label>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="Test Learner"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Testing Phone Number <span className="text-rose-500">*</span>
                </label>
                <PhoneInput id="test-learner-phone" value={testPhone} onChange={setTestPhone} />
                <p className="mt-1 text-[10px] text-slate-500">
                  If this number already belongs to a Test Learner, it will be reused safely across batches. Real student numbers are blocked.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="test@unisole.org"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {testError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {testError}
                </div>
              )}
              {testSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {testSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTestModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={testSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  {testSubmitting ? "Adding..." : "Add Test Learner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface CandidateRow {
  userId: string;
  name: string | null;
  phone: string | null;
  collegeName: string | null;
  programName: string | null;
  universityRollNumber: string | null;
  selectedPathwayTitle?: string | null;
  streamLabel?: string | null;
  currentBatchNames?: string[];
}

const PROGRAM_OPTIONS = [
  "BCA",
  "B.Com",
  "BBA",
  "B.A.",
  "B.Sc.",
  "B.Sc. Physics",
  "B.Sc. Chemistry",
  "B.Sc. Mathematics",
  "B.Sc. Medical",
  "B.Sc. Biotechnology",
];

export const AddStudentToBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, addStudentToBatch, assignExistingStudentsToBatch, updateBatchInfo } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  const currentEnrolledCount = batch
    ? batch.studentCount ?? students.filter((s) => s.batchId === batch.id).length
    : 0;

  const [collegeFilter, setCollegeFilter] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [fieldFilter, setFieldFilter] = useState("");
  const [collegeOptions, setCollegeOptions] = useState<string[]>([]);
  const [topicOptions, setTopicOptions] = useState<string[]>([
    "Generative AI",
    "Data Engineering",
    "Agentic AI",
    "Computer Vision",
    "Machine Learning in Industry",
  ]);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submittingBulk, setSubmittingBulk] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const [capacityInput, setCapacityInput] = useState<string>(String(batch?.capacity ?? 45));
  const [savingCapacity, setSavingCapacity] = useState(false);
  const [capacityNotice, setCapacityNotice] = useState("");

  const [showManual, setShowManual] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualError, setManualError] = useState("");

  useEffect(() => {
    if (USE_MOCK_DATA) return;
    v2Api
      .listInternshipTopics()
      .then((res) => {
        if (Array.isArray(res.topics) && res.topics.length > 0) {
          setTopicOptions(res.topics);
        }
        if (Array.isArray(res.colleges) && res.colleges.length > 0) {
          setCollegeOptions(res.colleges);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!batch) return;
    if (USE_MOCK_DATA) {
      const cQ = collegeFilter.trim().toLowerCase();
      const fQ = fieldFilter.trim().toLowerCase();
      const mockList: CandidateRow[] = students
        .filter((s) => s.batchId !== batch.id)
        .filter((s) => (!cQ ? true : s.collegeName.toLowerCase().includes(cQ)))
        .filter((_s) => (!fQ ? true : (batch.pathway || "").toLowerCase().includes(fQ)))
        .map((s) => ({
          userId: s.id,
          name: s.name,
          phone: s.phone,
          collegeName: s.collegeName,
          programName: "BCA",
          universityRollNumber: s.rollNumber,
          currentBatchNames: batches
            .filter((b) => b.id === s.batchId)
            .map((b) => b.name),
        }));
      setCandidates(mockList);
      return;
    }

    let cancelled = false;
    setLoadingCandidates(true);
    setBulkError("");
    setSelectedIds([]);
    const timer = setTimeout(() => {
      v2Api
        .listUnassignedStudents(batch.id, {
          college: collegeFilter || undefined,
          program: programFilter || undefined,
          field: fieldFilter || undefined,
        })
        .then((res) => {
          if (!cancelled) setCandidates(res.students || []);
        })
        .catch((err) => {
          if (!cancelled) setBulkError(err?.message || "Failed to load students");
        })
        .finally(() => {
          if (!cancelled) setLoadingCandidates(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [batch?.id, collegeFilter, programFilter, fieldFilter, students]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const allSelected =
    candidates.length > 0 && candidates.every((c) => selectedIds.includes(c.userId));

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(candidates.map((c) => c.userId));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkAssign = async () => {
    if (selectedIds.length === 0) return;
    setSubmittingBulk(true);
    setBulkError("");
    try {
      await assignExistingStudentsToBatch(batch.id, selectedIds);
      navigate(`/batches/${batch.id}/students`);
    } catch (err: any) {
      setBulkError(err?.message || "Failed to assign students");
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleUpdateCapacity = async () => {
    const parsed = Number(capacityInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
      setBulkError("Capacity must be a whole number between 1 and 200.");
      return;
    }
    setSavingCapacity(true);
    setBulkError("");
    setCapacityNotice("");
    try {
      await updateBatchInfo(batch.id, { capacity: parsed });
      setCapacityNotice(`Capacity updated to ${parsed}`);
    } catch (err: any) {
      setBulkError(err?.message || "Failed to update batch capacity");
    } finally {
      setSavingCapacity(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink to={`/batches/${batch.id}/students`} label="Back to Batch Students" />
      <PageHeader
        title="Bulk Add Students to Batch"
        subtitle={`Filter registered paid students by college, program, & field/topic and enroll them into ${batch.name}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <span className="text-xs font-medium text-slate-600">
              Capacity ({currentEnrolledCount}/{batch.capacity ?? 45}):
            </span>
            <input
              type="number"
              min={1}
              max={200}
              value={capacityInput}
              onChange={(e) => setCapacityInput(e.target.value)}
              className="w-16 rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={savingCapacity}
              onClick={handleUpdateCapacity}
              className="rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {savingCapacity ? "Saving..." : "Update"}
            </button>
          </div>
        }
      />
      {capacityNotice && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {capacityNotice}
        </p>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="bulk-college" className="block text-[11px] font-semibold text-slate-600">
              College Filter
            </label>
            <div className="relative mt-1">
              <input
                id="bulk-college"
                type="text"
                list="batch-college-options"
                value={collegeFilter}
                onChange={(e) => setCollegeFilter(e.target.value)}
                placeholder="e.g. Sarkaghat, Kotshera, Baijnath..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-7 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {collegeFilter && (
                <button
                  type="button"
                  onClick={() => setCollegeFilter("")}
                  aria-label="Clear college filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>
            <datalist id="batch-college-options">
              {collegeOptions.map((col) => (
                <option key={col} value={col} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="bulk-program" className="block text-[11px] font-semibold text-slate-600">
              Program / Course
            </label>
            <div className="relative mt-1">
              <input
                id="bulk-program"
                type="text"
                list="batch-program-options"
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                placeholder="e.g. BCA, B.Com, B.Sc. Physics..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-7 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {programFilter && (
                <button
                  type="button"
                  onClick={() => setProgramFilter("")}
                  aria-label="Clear program filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>
            <datalist id="batch-program-options">
              {PROGRAM_OPTIONS.map((prog) => (
                <option key={prog} value={prog} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="bulk-field" className="block text-[11px] font-semibold text-slate-600">
              Field / Topic
            </label>
            <div className="relative mt-1">
              <input
                id="bulk-field"
                type="text"
                list="batch-topic-options"
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value)}
                placeholder="e.g. Generative AI, Data Engineering..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-7 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {fieldFilter && (
                <button
                  type="button"
                  onClick={() => setFieldFilter("")}
                  aria-label="Clear field filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>
            <datalist id="batch-topic-options">
              {topicOptions.map((topic) => (
                <option key={topic} value={topic} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Select All ({candidates.length})
            </label>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              Paid students only
            </span>
            {(collegeFilter || programFilter || fieldFilter) && (
              <button
                type="button"
                onClick={() => {
                  setCollegeFilter("");
                  setProgramFilter("");
                  setFieldFilter("");
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Clear filters
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={selectedIds.length === 0 || submittingBulk}
            onClick={handleBulkAssign}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50 hover:bg-indigo-700"
          >
            {submittingBulk ? "Adding..." : `Add Selected Students (${selectedIds.length})`}
          </button>
        </div>

        {bulkError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{bulkError}</p>
        )}

        <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
          {loadingCandidates ? (
            <div className="p-6 text-center text-xs text-slate-500">Loading students...</div>
          ) : candidates.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching paid unassigned students found. Try clearing filters.
            </div>
          ) : (
            candidates.map((c) => {
              const checked = selectedIds.includes(c.userId);
              const existingBatches = c.currentBatchNames || [];
              return (
                <label
                  key={c.userId}
                  className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 ${
                    checked ? "bg-indigo-50/50" : ""
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 sm:flex-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOne(c.userId)}
                      className="mt-0.5 sm:mt-0 h-4 w-4 rounded border-slate-300 text-indigo-600 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 break-words">
                        {c.name || "Student"}{" "}
                        {c.universityRollNumber && (
                          <span className="text-xs text-slate-500">
                            ({c.universityRollNumber})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 break-words">
                        {c.collegeName || "College N/A"} ·{" "}
                        {c.streamLabel || c.programName || "Program N/A"} · {c.phone || ""}
                      </p>
                    </div>
                  </div>
                  {(existingBatches.length > 0 || c.selectedPathwayTitle) && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-7 sm:pl-0 sm:shrink-0">
                      {existingBatches.length > 0 && (
                        <StatusBadge
                          label={`In: ${existingBatches[0]}`}
                          tone="warning"
                        />
                      )}
                      {c.selectedPathwayTitle && (
                        <StatusBadge label={c.selectedPathwayTitle} tone="info" />
                      )}
                    </div>
                  )}
                </label>
              );
            })
          )}
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          {showManual ? "Hide manual single-student form" : "+ Add a new student directly"}
        </button>

        {showManual && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim()) return;
              if (!/^\+[1-9]\d{6,14}$/.test(phone.trim())) {
                setManualError("Enter a valid phone number with country code (e.g. +919876543210).");
                return;
              }
              setSubmittingManual(true);
              setManualError("");
              try {
                const created = await addStudentToBatch(batch.id, {
                  name,
                  phone,
                  email: email.trim(),
                  rollNumber: rollNumber.trim(),
                  collegeName: collegeName.trim(),
                });
                navigate(`/batches/${batch.id}/students/${created.id}`);
              } catch (err: any) {
                setManualError(err?.message || "Failed to add student.");
              } finally {
                setSubmittingManual(false);
              }
            }}
            className="mt-3 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            {manualError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{manualError}</p>
            )}
            <div>
              <label htmlFor="manual-stu-name" className="block text-xs font-semibold text-slate-700">
                Student Name *
              </label>
              <input
                id="manual-stu-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diya Thakur"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="manual-stu-phone" className="block text-xs font-semibold text-slate-700">
                  Phone *
                </label>
                <PhoneInput
                  id="manual-stu-phone"
                  value={phone}
                  onChange={setPhone}
                  required
                />
              </div>
              <div>
                <label htmlFor="manual-stu-roll" className="block text-xs font-semibold text-slate-700">
                  University Roll No.
                </label>
                <input
                  id="manual-stu-roll"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="24HP1234"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="manual-stu-email" className="block text-xs font-semibold text-slate-700">
                Email
              </label>
              <input
                id="manual-stu-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="diya@student.unisole.org"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="manual-stu-college" className="block text-xs font-semibold text-slate-700">
                College Name
              </label>
              <input
                id="manual-stu-college"
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="Government Degree College, Sarkaghat"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Link
                to={`/batches/${batch.id}/students`}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submittingManual}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submittingManual ? "Adding..." : "Add Student"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const RemoveStudentFromBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, removeStudentFromBatch, syncBatchRoster } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  useEffect(() => {
    if (!USE_MOCK_DATA && batchId) {
      void syncBatchRoster(batchId);
    }
  }, [batchId, syncBatchRoster]);
  const batchStudents = students.filter((s) => s.batchId === batchId);
  const [selectedId, setSelectedId] = useState(batchStudents[0]?.id || "");
  const [confirmed, setConfirmed] = useState(false);
  const effectiveSelectedId =
    batchStudents.some((s) => s.id === selectedId) ? selectedId : batchStudents[0]?.id || "";
  const selectedStudent = batchStudents.find((s) => s.id === effectiveSelectedId);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}/students`} label="Back to Batch Students" />
      <PageHeader
        title="Remove Student from Batch"
        subtitle={`Unenroll a learner from ${batch.name}.`}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!effectiveSelectedId || !confirmed) return;
          removeStudentFromBatch(effectiveSelectedId, batch.id);
          navigate(`/batches/${batch.id}/students`);
        }}
        className="space-y-4 rounded-xl border border-rose-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="remove-student-select" className="block text-xs font-semibold text-slate-700">
            Student *
          </label>
          <select
            id="remove-student-select"
            value={effectiveSelectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setConfirmed(false);
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            {batchStudents.length === 0 ? (
              <option value="">No students in batch</option>
            ) : (
              batchStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.rollNumber})
                </option>
              ))
            )}
          </select>
        </div>

        {selectedStudent && (
          <label className="flex items-start gap-2.5 rounded-lg bg-rose-50 p-3 text-xs text-rose-800 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-rose-300 text-rose-600 shrink-0"
            />
            <span>
              I confirm removing <strong>{selectedStudent.name}</strong> from {batch.name}.
            </span>
          </label>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}/students`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!effectiveSelectedId || !confirmed}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-rose-700"
          >
            Remove Student
          </button>
        </div>
      </form>
    </div>
  );
};

export const StudentProfileScreen: React.FC = () => {
  const { batchId, studentId } = useParams<{ batchId: string; studentId: string }>();
  const { batches, students, startMasquerade, persona } = useLmsStore();
  const navigate = useNavigate();
  const location = useLocation();

  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);
  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/students`} label="Back to Batch Students" />;
  }

  const navState = (location.state as { backTo?: string; backLabel?: string } | null) || null;
  const backTo = navState?.backTo || `/batches/${batch.id}/students`;
  const backLabel = navState?.backLabel || `Back to ${batch.name} Students`;

  return (
    <div className="space-y-6">
      <BackLink to={backTo} label={backLabel} />
      <PageHeader
        title={student.name}
        subtitle={`${student.rollNumber} · ${student.collegeName}`}
        actions={
          persona === "admin" ? (
            <button
              type="button"
              onClick={() => {
                startMasquerade(student.id, location.pathname);
                navigate("/student");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
            >
              <Eye className="h-4 w-4" />
              Masquerade Learner
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance"
          value={student.attendanceRate !== null ? `${student.attendanceRate}%` : "—"}
          hint={student.attendanceRate === null ? "Tracking pending" : undefined}
          icon={<User className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={student.assignmentScoreAvg !== null ? `${student.assignmentScoreAvg}%` : "—"}
          hint={student.assignmentScoreAvg === null ? "No graded scores yet" : undefined}
          icon={<User className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logbook Hours"
          value={`${student.logbookHours} hrs`}
          icon={<User className="h-5 w-5" />}
          accent="green"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Contact &amp; Verification</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-slate-600">
          {persona === "admin" && (
            <p>
              <span className="font-medium text-slate-900">Phone:</span> {student.phone || "—"}
            </p>
          )}
          <p>
            <span className="font-medium text-slate-900">Email:</span> {student.email || "—"}
          </p>
          <p>
            <span className="font-medium text-slate-900">Batch:</span> {batch.name}
          </p>
          <p>
            <span className="font-medium text-slate-900">Telegram:</span>{" "}
            {student.telegramVerified
              ? `Linked${student.telegramHandle ? ` (${student.telegramHandle})` : ""}`
              : "Not linked"}
          </p>
        </div>
      </div>
    </div>
  );
};

export const BatchAttendanceDetailsScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const list = students.filter((s) => s.batchId === batch.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Attendance Details"
        subtitle={
          batch.attendanceAvg !== null
            ? `${batch.name} · Overall ${batch.attendanceAvg}% attendance`
            : `${batch.name} · Attendance tracking pending`
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No students in this batch yet.</div>
        ) : (
          list.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500">{s.rollNumber}</p>
              </div>
              <StatusBadge
                label={s.attendanceRate !== null ? `${s.attendanceRate}%` : "Not tracked"}
                tone={
                  s.attendanceRate === null
                    ? "neutral"
                    : s.attendanceRate >= 85
                    ? "success"
                    : "warning"
                }
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const BatchStudentPerformanceScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const list = students.filter((s) => s.batchId === batch.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Student Performance"
        subtitle={`Per-learner progress breakdown for ${batch.name}.`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No students in this batch yet.</div>
        ) : (
          list.map((s) => (
            <Link
              key={s.id}
              to={`/batches/${batch.id}/students/${s.id}`}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500">{s.rollNumber}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {s.attendanceRate !== null && (
                  <StatusBadge label={`Att ${s.attendanceRate}%`} tone="violet" />
                )}
                {s.assignmentScoreAvg !== null && (
                  <StatusBadge label={`Score ${s.assignmentScoreAvg}%`} tone="info" />
                )}
                <StatusBadge label={`${s.logbookHours}h Logbook`} tone="success" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

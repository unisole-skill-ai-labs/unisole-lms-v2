import React, { useEffect, useMemo, useState } from "react";
import { ChevronRight, Eye, Plus, Search, Trash2, User } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";

export const BatchStudentsListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students } = useLmsStore();
  const [query, setQuery] = useState("");
  const batch = batches.find((b) => b.id === batchId);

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
        subtitle={`${batch.name} · ${list.length} learners`}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to={`/batches/${batch.id}/students/remove`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Student
            </Link>
            <Link
              to={`/batches/${batch.id}/students/add`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Student
            </Link>
          </div>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students by name, roll number, or college..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No students in this batch.</div>
        ) : (
          list.map((stu) => (
            <Link
              key={stu.id}
              to={`/batches/${batch.id}/students/${stu.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{stu.name}</p>
                    <StatusBadge label={stu.rollNumber} tone="neutral" />
                  </div>
                  <p className="truncate text-xs text-slate-500">{stu.collegeName}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge
                  label={stu.telegramVerified ? "Telegram OK" : "TG Pending"}
                  tone={stu.telegramVerified ? "success" : "warning"}
                />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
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
}

export const AddStudentToBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, addStudentToBatch, assignExistingStudentsToBatch, updateBatchInfo } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  const currentEnrolledCount = batch ? students.filter((s) => s.batchId === batch.id).length : 0;

  const [collegeFilter, setCollegeFilter] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [fieldFilter, setFieldFilter] = useState("");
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

  useEffect(() => {
    if (USE_MOCK_DATA) return;
    v2Api
      .listInternshipTopics()
      .then((res) => {
        if (Array.isArray(res.topics) && res.topics.length > 0) {
          setTopicOptions(res.topics);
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
        }));
      setCandidates(mockList);
      return;
    }

    let cancelled = false;
    setLoadingCandidates(true);
    setBulkError("");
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

    return () => {
      cancelled = true;
    };
  }, [batch?.id, collegeFilter, programFilter, fieldFilter, students]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const allSelected =
    candidates.length > 0 && candidates.every((c) => selectedIds.includes(c.userId));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(candidates.map((c) => c.userId));
    }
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
        subtitle={`Filter registered students by College & Program and enroll them into ${batch.name}.`}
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
              className="w-16 rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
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

      {/* Bulk Filter & Multi-Select Picker */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">
              College Filter
            </label>
            <input
              type="text"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              placeholder="e.g. Sarkaghat, Kotshera..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">
              Program / Course
            </label>
            <input
              type="text"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              placeholder="e.g. BCA, B.Com, B.Sc..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">
              Field / Topic
            </label>
            <input
              type="text"
              list="batch-topic-options"
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              placeholder="e.g. Generative AI, Data Engineering..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <datalist id="batch-topic-options">
              {topicOptions.map((topic) => (
                <option key={topic} value={topic} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Select All ({candidates.length})
            </label>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              Paid students only
            </span>
          </div>
          <button
            type="button"
            disabled={selectedIds.length === 0 || submittingBulk}
            onClick={handleBulkAssign}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50 hover:bg-blue-700"
          >
            {submittingBulk
              ? "Adding..."
              : `Add Selected Students (${selectedIds.length})`}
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
              return (
                <label
                  key={c.userId}
                  className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 ${
                    checked ? "bg-blue-50/50" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOne(c.userId)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {c.name || "Student"}{" "}
                        {c.universityRollNumber && (
                          <span className="text-xs text-slate-500">
                            ({c.universityRollNumber})
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {c.collegeName || "College N/A"} · {c.programName || "Program N/A"} ·{" "}
                        {c.phone || ""}
                      </p>
                    </div>
                  </div>
                  {c.selectedPathwayTitle && (
                    <StatusBadge label={c.selectedPathwayTitle} tone="info" />
                  )}
                </label>
              );
            })
          )}
        </div>
      </div>

      {/* Optional Manual Single-Student Fallback */}
      <div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          {showManual ? "Hide manual single-student form" : "+ Or add a single student manually"}
        </button>

        {showManual && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !phone.trim()) return;
              const created = addStudentToBatch(batch.id, {
                name,
                phone,
                email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@student.unisole.org`,
                rollNumber: rollNumber || "24HPNEW",
                collegeName: collegeName || "Government Degree College, Shimla",
              });
              navigate(`/batches/${batch.id}/students/${created.id}`);
            }}
            className="mt-3 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700">Student Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diya Thakur"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 78764 55555"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">University Roll No.</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="24HP1234"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="diya@student.unisole.org"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">College Name</label>
              <input
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="Government Degree College, Sarkaghat"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Add Student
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
  const { batches, students, removeStudentFromBatch } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  const batchStudents = students.filter((s) => s.batchId === batchId);
  const [selectedId, setSelectedId] = useState(batchStudents[0]?.id || "");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}/students`} label="Back to Batch Students" />
      <PageHeader title="Remove Student from Batch" subtitle={`Select learner to remove from ${batch.name}.`} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!selectedId) return;
          removeStudentFromBatch(selectedId);
          navigate(`/batches/${batch.id}/students`);
        }}
        className="space-y-4 rounded-xl border border-rose-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Student *</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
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
        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}/students`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!selectedId}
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
  const { batches, students, startMasquerade } = useLmsStore();
  const navigate = useNavigate();

  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);
  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/students`} label="Back to Batch Students" />;
  }

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/students`} label={`Back to ${batch.name} Students`} />
      <PageHeader
        title={student.name}
        subtitle={`${student.rollNumber} · ${student.collegeName}`}
        actions={
          <button
            type="button"
            onClick={() => {
              startMasquerade(student.id);
              navigate("/student");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
          >
            <Eye className="h-4 w-4" />
            Masquerade Learner
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance"
          value={`${student.attendanceRate}%`}
          icon={<User className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={`${student.assignmentScoreAvg}%`}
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
          <p>
            <span className="font-medium text-slate-900">Phone:</span> {student.phone}
          </p>
          <p>
            <span className="font-medium text-slate-900">Email:</span> {student.email}
          </p>
          <p>
            <span className="font-medium text-slate-900">Batch:</span> {batch.name} ({batch.code})
          </p>
          <p>
            <span className="font-medium text-slate-900">Telegram:</span>{" "}
            {student.telegramVerified ? `Verified (${student.telegramHandle})` : "Not verified"}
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
        subtitle={`${batch.name} · Overall ${batch.attendanceAvg}% attendance`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.map((s) => (
          <div key={s.id} className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">{s.name}</p>
              <p className="text-xs text-slate-500">{s.rollNumber}</p>
            </div>
            <StatusBadge
              label={`${s.attendanceRate}%`}
              tone={s.attendanceRate >= 85 ? "success" : "warning"}
            />
          </div>
        ))}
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
        {list.map((s) => (
          <Link
            key={s.id}
            to={`/batches/${batch.id}/students/${s.id}`}
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">{s.name}</p>
              <p className="text-xs text-slate-500">{s.rollNumber}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge label={`Att ${s.attendanceRate}%`} tone="violet" />
              <StatusBadge label={`Score ${s.assignmentScoreAvg}%`} tone="info" />
              <StatusBadge label={`${s.logbookHours}h Logbook`} tone="success" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};


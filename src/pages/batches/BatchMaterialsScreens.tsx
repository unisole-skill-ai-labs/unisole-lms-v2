import React, { useMemo, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import type { StudyMaterial } from "@/types/lms";

export const StudyMaterialListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, materials } = useLmsStore();
  const [typeFilter, setTypeFilter] = useState<"all" | StudyMaterial["type"]>("all");
  const batch = batches.find((b) => b.id === batchId);

  const list = useMemo(
    () =>
      materials.filter(
        (m) => m.batchId === batchId && (typeFilter === "all" || m.type === typeFilter)
      ),
    [materials, batchId, typeFilter]
  );

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Study Material List"
        subtitle={`${batch.name} · ${list.length} items`}
        actions={
          <Link
            to={`/batches/${batch.id}/materials/upload`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Study Material
          </Link>
        }
      />

      <div className="flex items-center gap-1.5">
        {(["all", "PDF", "Slides", "Code", "Video"] as const).map((tp) => (
          <button
            key={tp}
            type="button"
            onClick={() => setTypeFilter(tp)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              typeFilter === tp
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tp}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No study material uploaded yet.</div>
        ) : (
          list.map((mat) => (
            <div key={mat.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{mat.title}</p>
                  <p className="text-xs text-slate-500">
                    Uploaded by {mat.uploadedBy} on {mat.uploadedAt} · {mat.sizeLabel}
                  </p>
                </div>
              </div>
              <StatusBadge label={mat.type} tone="info" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const UploadStudyMaterialScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, uploadStudyMaterial } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<StudyMaterial["type"]>("PDF");
  const [sizeLabel, setSizeLabel] = useState("1.5 MB");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/materials`} label="Back to Study Material" />
      <PageHeader title="Upload Study Material" subtitle={`Share a resource with ${batch.name}.`} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          uploadStudyMaterial(batch.id, { title, type, sizeLabel });
          navigate(`/batches/${batch.id}/materials`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Material Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Week 2 REST API Starter Code"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Format</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as StudyMaterial["type"])}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="PDF">PDF</option>
              <option value="Slides">Slides</option>
              <option value="Code">Code</option>
              <option value="Video">Video</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Size / Duration</label>
            <input
              type="text"
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/materials`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Upload Material
          </button>
        </div>
      </form>
    </div>
  );
};


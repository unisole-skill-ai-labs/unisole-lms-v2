import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, FileText, Upload } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { v2Api } from "@/lib/v2Api";
import type { StudyMaterial } from "@/types/lms";

function inferFormatFromFileName(name: string): StudyMaterial["type"] {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (ext === "pdf") return "PDF";
  if (["ppt", "pptx"].includes(ext)) return "Slides";
  if (["mp4"].includes(ext)) return "Video";
  if (["py", "js", "ts", "jsx", "tsx", "java", "c", "cpp", "sql", "html", "css", "json", "zip"].includes(ext)) {
    return "Code";
  }
  return "Document";
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const StudyMaterialListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, materials } = useLmsStore();
  const [typeFilter, setTypeFilter] = useState<"all" | StudyMaterial["type"]>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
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
        subtitle={`${batch.name} · ${list.length} ${list.length === 1 ? "item" : "items"}`}
        actions={
          <Link
            to={`/batches/${batch.id}/materials/upload`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Study Material
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {(["all", "PDF", "Slides", "Code", "Video", "Document"] as const).map((tp) => (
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
            {tp === "all" ? "All" : tp}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No study material uploaded yet.</div>
        ) : (
          list.map((mat) => {
            const firstUrl = mat.resources?.[0]?.url;
            const hasDetails = Boolean(mat.content || mat.description || (mat.resources && mat.resources.length > 0));
            const isExpanded = expandedId === mat.id;
            return (
              <div key={mat.id} className="transition-colors hover:bg-slate-50/70">
                <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (hasDetails) setExpandedId(isExpanded ? null : mat.id);
                    }}
                    className={`flex items-start sm:items-center gap-3.5 min-w-0 flex-1 text-left ${
                      hasDetails ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 leading-snug sm:truncate">{mat.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 sm:truncate">
                        {mat.uploadedBy} · {mat.uploadedAt} · {mat.sizeLabel}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center justify-end gap-2 pl-[54px] sm:pl-0 shrink-0">
                    {firstUrl &&
                      (firstUrl.startsWith("/api/v2/materials/") ? (
                        <button
                          type="button"
                          onClick={() => void v2Api.openAuthorizedFile(firstUrl, mat.title)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open
                        </button>
                      ) : (
                        <a
                          href={firstUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open
                        </a>
                      ))}
                    <StatusBadge label={mat.type} tone="info" />
                    {hasDetails && (
                      <button
                        type="button"
                        aria-label={isExpanded ? "Collapse material details" : "Expand material details"}
                        onClick={() => setExpandedId(isExpanded ? null : mat.id)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                </div>
                {isExpanded && hasDetails && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 space-y-2.5">
                    {(mat.content || mat.description) && (
                      <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                        {mat.content || mat.description}
                      </p>
                    )}
                    {mat.resources && mat.resources.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {mat.resources.map((r, i) =>
                          r.url?.startsWith("/api/v2/materials/") ? (
                            <button
                              key={i}
                              type="button"
                              onClick={() => void v2Api.openAuthorizedFile(r.url, r.title || mat.title)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>{r.title || r.url}</span>
                            </button>
                          ) : (
                            <a
                              key={i}
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>{r.title || r.url}</span>
                            </a>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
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
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    if (!title.trim()) {
      setTitle(picked.name.replace(/\.[^.]+$/, ""));
    }
    setType(inferFormatFromFileName(picked.name));
    setSizeLabel(formatBytes(picked.size));
    setErrorMsg("");
  };

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/materials`} label="Back to Study Material" />
      <PageHeader title="Upload Study Material" subtitle={`Share a local file, link, or notes with ${batch.name}.`} />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          if (!file && !url.trim() && !content.trim()) {
            setErrorMsg("Upload a local file, provide a resource URL, or add notes.");
            return;
          }
          setSubmitting(true);
          setErrorMsg("");
          try {
            await uploadStudyMaterial(batch.id, {
              title,
              type,
              sizeLabel,
              file: file || undefined,
              url: file ? undefined : url.trim() || undefined,
              content: content.trim() || undefined,
            });
            navigate(`/batches/${batch.id}/materials`);
          } catch (err: any) {
            setErrorMsg(err?.message || "Failed to upload study material.");
          } finally {
            setSubmitting(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Upload Local File (PDF, Slides, Docs, Code, ZIP, Images, MP4 — max 25 MB)
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <label
              htmlFor="mat-file"
              className="inline-flex flex-1 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/50 px-4 py-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {file ? `${file.name} (${formatBytes(file.size)})` : "Choose file from computer"}
              </span>
              <input
                id="mat-file"
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.xls,.xlsx,.json,.zip,.png,.jpg,.jpeg,.webp,.py,.js,.ts,.jsx,.tsx,.java,.c,.cpp,.sql,.html,.css,.mp4"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {file && (
              <button
                type="button"
                onClick={() => setFile(null)}
                className="text-xs font-medium text-slate-500 hover:text-rose-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="mat-title" className="block text-xs font-semibold text-slate-700">
            Material Title *
          </label>
          <input
            id="mat-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Week 2 REST API Starter Code"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="mat-type" className="block text-xs font-semibold text-slate-700">
              Format
            </label>
            <select
              id="mat-type"
              value={type}
              onChange={(e) => setType(e.target.value as StudyMaterial["type"])}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="PDF">PDF</option>
              <option value="Slides">Slides</option>
              <option value="Code">Code</option>
              <option value="Video">Video</option>
              <option value="Document">Document</option>
            </select>
          </div>
          <div>
            <label htmlFor="mat-size" className="block text-xs font-semibold text-slate-700">
              Size / Duration
            </label>
            <input
              id="mat-size"
              type="text"
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="mat-url" className="block text-xs font-semibold text-slate-700">
            Resource URL
          </label>
          <input
            id="mat-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://drive.google.com/... or https://github.com/..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="mat-content" className="block text-xs font-semibold text-slate-700">
            Notes / Summary
          </label>
          <textarea
            id="mat-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Optional reading notes or instructions for students..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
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
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Uploading..." : "Upload Material"}
          </button>
        </div>
      </form>
    </div>
  );
};


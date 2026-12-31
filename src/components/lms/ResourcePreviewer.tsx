import React, { useEffect, useState } from "react";
import { Download, FileCode, FileText, Globe } from "lucide-react";
import { API_BASE, getStoredToken, v2Api } from "@/lib/v2Api";

const TEXT_EXT_RE = /\.(txt|md|markdown|json|py|js|ts|tsx|jsx|sql|csv|html|css|yml|yaml|sh)(\?.*)?$/i;
const PDF_EXT_RE = /\.pdf(\?.*)?$/i;

export const ResourcePreviewer: React.FC<{
  url: string;
  title: string;
  defaultOpen?: boolean;
}> = ({ url, title, defaultOpen = true }) => {
  const isApiFile = url.startsWith("/api/v2/materials/");
  const isLocalAsset = url.startsWith("/") && !isApiFile;
  const isPdf = PDF_EXT_RE.test(url) || PDF_EXT_RE.test(title);
  const isText = TEXT_EXT_RE.test(url) || TEXT_EXT_RE.test(title);
  const isWebLink = /^https?:\/\//i.test(url) && !isPdf && !isText;

  const [loading, setLoading] = useState(defaultOpen && (isApiFile || isText));
  const [error, setError] = useState("");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [detectedMime, setDetectedMime] = useState<string>("");

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  useEffect(() => {
    if (!defaultOpen) return;
    if (isLocalAsset || isWebLink) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    const fullUrl = url.startsWith("http") ? url : `${API_BASE}${url}`;
    const token = isApiFile ? getStoredToken() : null;

    fetch(fullUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Preview unavailable (${res.status})`);
        const mime = res.headers.get("content-type") || "";
        if (cancelled) return;
        setDetectedMime(mime);
        if (
          isText ||
          mime.startsWith("text/") ||
          mime.includes("json") ||
          mime.includes("javascript")
        ) {
          const txt = await res.text();
          if (!cancelled) setTextContent(txt);
        } else {
          const blob = await res.blob();
          if (!cancelled) setBlobUrl(URL.createObjectURL(blob));
        }
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || "Inline preview unavailable for this file.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [url, defaultOpen, isApiFile, isLocalAsset, isText, isWebLink]);

  const directIframeUrl = isLocalAsset || isWebLink ? url : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0 text-xs font-medium text-slate-700">
          {isText ? (
            <FileCode className="h-4 w-4 text-indigo-600 shrink-0" />
          ) : isWebLink ? (
            <Globe className="h-4 w-4 text-indigo-600 shrink-0" />
          ) : (
            <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
          )}
          <span className="truncate">{title}</span>
        </div>

        {(isApiFile || isLocalAsset) && (
          <button
            type="button"
            onClick={() => {
              if (isApiFile) {
                void v2Api.openAuthorizedFile(url, title);
              } else {
                const a = document.createElement("a");
                a.href = url;
                a.download = title;
                document.body.appendChild(a);
                a.click();
                a.remove();
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <Download className="h-3 w-3" />
            Download
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-500">Loading document preview...</div>
      ) : error ? (
        <div className="p-8 text-center text-xs text-rose-600">{error}</div>
      ) : textContent !== null ? (
        <pre className="max-h-[540px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 whitespace-pre-wrap">
          {textContent}
        </pre>
      ) : directIframeUrl ? (
        <iframe
          src={directIframeUrl}
          title={title}
          className="h-[620px] w-full bg-slate-100"
          sandbox={isWebLink ? "allow-scripts allow-same-origin allow-forms" : undefined}
        />
      ) : blobUrl ? (
        detectedMime.includes("pdf") || isPdf ? (
          <iframe src={blobUrl} title={title} className="h-[620px] w-full bg-slate-100" />
        ) : (
          <div className="p-4 flex justify-center bg-slate-50">
            <img src={blobUrl} alt={title} className="max-h-[540px] rounded-lg object-contain" />
          </div>
        )
      ) : null}
    </div>
  );
};

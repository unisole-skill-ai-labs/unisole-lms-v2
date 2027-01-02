import { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, Home, RefreshCw } from "lucide-react";
import { reportError } from "@/lib/telemetry";

interface Props {
  children: ReactNode;
  homePath?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorRefId?: string;
}

function isChunkLoadError(error?: Error): boolean {
  if (!error) return false;
  const name = error.name || "";
  const msg = error.message || "";
  return (
    name === "ChunkLoadError" ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Loading chunk") ||
    msg.includes("Importing a module script failed")
  );
}

export class ChunkErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Error caught by ChunkErrorBoundary:", error, errorInfo);
    const isChunk = isChunkLoadError(error);
    const errorRefId = reportError({
      source: isChunk ? "chunk_load" : "error_boundary",
      severity: "fatal",
      error,
      componentStack: errorInfo.componentStack || null,
      metadata: {
        boundary: "ChunkErrorBoundary",
        homePath: this.props.homePath || "/",
      },
      immediate: true,
    });
    this.setState({ errorRefId });
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.reload();
  };

  private handleBackHome = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.assign(this.props.homePath || "/");
  };

  public render() {
    if (this.state.hasError) {
      const isChunk = isChunkLoadError(this.state.error);
      return (
        <div className="w-full min-h-[50vh] flex flex-col items-center justify-center p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 mb-4 shadow-sm">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            {isChunk ? "Unable to load page content" : "Something went wrong on this page"}
          </h2>
          <p className="text-xs text-slate-500 max-w-sm mb-3 leading-relaxed">
            {isChunk
              ? "A network interruption or updated version occurred. Please check your connection and tap reload to try again."
              : "An unexpected error occurred while rendering this view. You can reload or return to the dashboard."}
          </p>
          {this.state.errorRefId && (
            <p className="mb-4 rounded-md bg-slate-100 px-2.5 py-1 font-mono text-[10px] text-slate-500">
              Ref: {this.state.errorRefId}
            </p>
          )}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reload</span>
            </button>
            {!isChunk && (
              <button
                type="button"
                onClick={this.handleBackHome}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Back to dashboard</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ChunkErrorBoundary;

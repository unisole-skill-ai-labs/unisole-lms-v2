import React, { useEffect, useState } from "react";
import { ChevronRight, Plus, Radio, ShieldCheck } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";
import type { Broadcast } from "@/types/lms";

export const BroadcastsScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, broadcasts, students } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const batchBroadcasts = broadcasts.filter((b) => b.batchId === batch.id);
  const batchStudents = students.filter((s) => s.batchId === batch.id);
  const verifiedCount = batchStudents.filter((s) => s.telegramVerified).length;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Broadcasts"
        subtitle={`${batch.name} · Announcements & Telegram delivery status`}
        actions={
          <Link
            to={`/batches/${batch.id}/broadcasts/new`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create New Broadcast
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <EntityNavCard
          to={`/batches/${batch.id}/broadcasts/list`}
          title="Broadcast List"
          description="Browse all sent broadcasts and open delivery details."
          meta={`${batchBroadcasts.length} ${batchBroadcasts.length === 1 ? "broadcast" : "broadcasts"}`}
          icon={<Radio className="h-5 w-5" />}
          accent="orange"
        />
        <EntityNavCard
          to={`/batches/${batch.id}/broadcasts/telegram`}
          title="Telegram Verification List"
          description="Check which students have linked Telegram for instant alerts."
          meta={`${verifiedCount}/${batchStudents.length} linked`}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="green"
        />
      </div>
    </div>
  );
};

export const BroadcastListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, broadcasts } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const list = broadcasts.filter((b) => b.batchId === batch.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/broadcasts`} label="Back to Broadcasts" />
      <PageHeader
        title="Broadcast List"
        subtitle={`${batch.name} · ${list.length} sent ${list.length === 1 ? "broadcast" : "broadcasts"}`}
        actions={
          <Link
            to={`/batches/${batch.id}/broadcasts/new`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create New Broadcast
          </Link>
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No broadcasts sent yet.</div>
        ) : (
          list.map((bc) => (
            <Link
              key={bc.id}
              to={`/batches/${batch.id}/broadcasts/${bc.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{bc.title}</p>
                <p className="text-xs text-slate-500">
                  {bc.sentAt} · {bc.sentBy} · {bc.deliveredCount} learners
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {bc.isGlobal && <StatusBadge label="Global" tone="violet" />}
                <StatusBadge label={bc.channel} tone="info" />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const CreateNewBroadcastScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, createBroadcast } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState<Broadcast["channel"]>("In-App Only");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/broadcasts/list`} label="Back to Broadcast List" />
      <PageHeader title="Create New Broadcast" subtitle={`Send an announcement to ${batch.name}.`} />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim() || !message.trim()) return;
          setSubmitting(true);
          setErrorMsg("");
          try {
            const created = await createBroadcast(batch.id, { title, message, channel });
            navigate(`/batches/${batch.id}/broadcasts/${created.id}`);
          } catch (err: any) {
            setErrorMsg(err?.message || "Failed to send broadcast.");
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
          <label htmlFor="bcast-title" className="block text-xs font-semibold text-slate-700">
            Title *
          </label>
          <input
            id="bcast-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Tomorrow's Live Class Timing Update"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="bcast-channel" className="block text-xs font-semibold text-slate-700">
            Delivery Channel
          </label>
          <select
            id="bcast-channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as Broadcast["channel"])}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="In-App Only">In-App Only</option>
            <option value="In-App + Telegram">In-App + Telegram (DMs linked learners)</option>
          </select>
        </div>
        <div>
          <label htmlFor="bcast-message" className="block text-xs font-semibold text-slate-700">
            Message *
          </label>
          <textarea
            id="bcast-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a clear announcement..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/broadcasts/list`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Send Broadcast"}
          </button>
        </div>
      </form>
    </div>
  );
};

export const BroadcastDetailsScreen: React.FC = () => {
  const { batchId, broadcastId } = useParams<{ batchId: string; broadcastId: string }>();
  const { batches, broadcasts } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const bc = broadcasts.find((b) => b.id === broadcastId);

  if (!batch || !bc) {
    return <BackLink to={`/batches/${batchId || ""}/broadcasts/list`} label="Back to Broadcast List" />;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to={`/batches/${batch.id}/broadcasts/list`} label="Back to Broadcast List" />
      <PageHeader
        title={bc.title}
        subtitle={`Sent by ${bc.sentBy} · ${bc.sentAt} · ${bc.deliveredCount} learners`}
        actions={<StatusBadge label={bc.channel} tone="info" />}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bc.message}</p>
      </div>
    </div>
  );
};

export const TelegramVerificationListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, persona } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const [liveList, setLiveList] = useState<
    Array<{
      studentId: string;
      name: string | null;
      rollNumber: string | null;
      phone: string | null;
      telegramVerified: boolean;
      telegramHandle?: string | null;
    }>
  >([]);
  const [loading, setLoading] = useState(!USE_MOCK_DATA);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!batch || USE_MOCK_DATA) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorMsg("");
    v2Api
      .getBatchTelegramList(batch.id)
      .then((res) => {
        if (!cancelled) setLiveList(res.students || []);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || "Failed to load Telegram status.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [batch?.id]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const list = USE_MOCK_DATA
    ? students
        .filter((s) => s.batchId === batch.id)
        .map((s) => ({
          studentId: s.id,
          name: s.name,
          rollNumber: s.rollNumber,
          phone: s.phone,
          telegramVerified: s.telegramVerified,
          telegramHandle: s.telegramHandle || null,
        }))
    : liveList;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/broadcasts`} label="Back to Broadcasts" />
      <PageHeader
        title="Telegram Verification List"
        subtitle={`${batch.name} · Learner Telegram link status`}
      />

      {errorMsg && (
        <p className="rounded-lg bg-rose-50 px-4 py-2 text-xs text-rose-700">{errorMsg}</p>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading Telegram link status...</div>
        ) : list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No students in this batch yet.</div>
        ) : (
          list.map((stu) => (
            <div key={stu.studentId} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{stu.name || "Student"}</p>
                <p className="truncate text-xs text-slate-500">
                  {[stu.rollNumber || "—", stu.telegramHandle || (persona === "admin" ? stu.phone : "")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <StatusBadge
                label={stu.telegramVerified ? "Linked" : "Not Linked"}
                tone={stu.telegramVerified ? "success" : "warning"}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

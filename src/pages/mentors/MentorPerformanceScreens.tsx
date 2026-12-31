import React, { useEffect, useState } from "react";
import { Bot, Star } from "lucide-react";
import { useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";
import { formatTimestamp } from "@/lib/v2Mappers";

export const MentorPerformanceScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}`} label={`Back to ${mentor.name}`} />
      <PageHeader
        title="Mentor Performance"
        subtitle={`Student feedback and AI transcript evaluation for ${mentor.name}.`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Student Rating"
          value={mentor.studentRating !== null ? `${mentor.studentRating} / 5.0` : "Not rated"}
          hint={
            mentor.ratingCount
              ? `Based on ${mentor.ratingCount} student ${mentor.ratingCount === 1 ? "review" : "reviews"}`
              : "No post-lecture student ratings yet"
          }
          icon={<Star className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="AI Rating (Transcripts)"
          value={mentor.aiRating !== null ? `${mentor.aiRating} / 5.0` : "Pending"}
          hint="Generated automatically once transcript scoring runs"
          icon={<Bot className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <EntityNavCard
          to={`/mentors/${mentor.id}/performance/student-rating`}
          title="Mentor Student Rating"
          description="Detailed student scores & qualitative session feedback."
          meta={mentor.studentRating !== null ? `${mentor.studentRating}★ average` : "No ratings yet"}
          icon={<Star className="h-5 w-5" />}
          accent="blue"
        />
        <EntityNavCard
          to={`/mentors/${mentor.id}/performance/ai-rating`}
          title="Mentor AI Rating"
          description="Transcript-analyzed clarity, pacing & Q&A depth."
          meta={mentor.aiRating !== null ? `${mentor.aiRating}★ AI score` : "Pending evaluation"}
          icon={<Bot className="h-5 w-5" />}
          accent="violet"
        />
      </div>
    </div>
  );
};

export const MentorStudentRatingScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  const [liveRatings, setLiveRatings] = useState<
    Array<{
      id: string;
      studentName: string;
      lectureTitle: string;
      rating: number;
      feedback: string | null;
      createdAt: string;
    }>
  >([]);
  const [loading, setLoading] = useState(!USE_MOCK_DATA);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!mentorId || USE_MOCK_DATA) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    v2Api
      .getMentor(mentorId)
      .then((res) => {
        if (!cancelled) setLiveRatings(Array.isArray(res?.ratings) ? res.ratings : []);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || "Failed to load student ratings.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mentorId]);

  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const reviews = USE_MOCK_DATA
    ? [
        {
          id: "r1",
          studentName: "Ananya Chauhan",
          lectureTitle: "Python Functions, Scope & Clean Modules",
          rating: 5,
          feedback: "Very clear live debugging examples and patient Q&A.",
          createdAt: "2026-12-28",
        },
        {
          id: "r2",
          studentName: "Sneha Sharma",
          lectureTitle: "Data Structures Practice Lab",
          rating: 4.5,
          feedback: "Helpful pace, liked the real-world dataset walkthrough.",
          createdAt: "2026-12-26",
        },
      ]
    : liveRatings;

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}/performance`} label="Back to Mentor Performance" />
      <PageHeader
        title="Mentor Student Rating"
        subtitle={
          mentor.studentRating !== null
            ? `${mentor.name} · Overall ${mentor.studentRating} / 5.0`
            : `${mentor.name} · No ratings yet`
        }
      />

      {errorMsg && (
        <p className="rounded-lg bg-rose-50 px-4 py-2 text-xs text-rose-700">{errorMsg}</p>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading student ratings...</div>
        ) : reviews.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No student session ratings recorded for this mentor yet.
          </div>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="p-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {rev.lectureTitle || "Session Feedback"}
                </p>
                {rev.feedback && (
                  <p className="mt-1 text-sm text-slate-600">"{rev.feedback}"</p>
                )}
                <p className="mt-1.5 text-xs text-slate-500">
                  By {rev.studentName || "Student"} · {formatTimestamp(rev.createdAt)}
                </p>
              </div>
              <StatusBadge label={`${rev.rating} ★`} tone="info" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const MentorAIRatingScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const rubric = USE_MOCK_DATA
    ? [
        { metric: "Concept Clarity & Structure", score: "4.8 / 5.0", note: "Clear step-by-step code walkthroughs." },
        { metric: "Student Q&A Engagement", score: "4.7 / 5.0", note: "Addressed 11/11 student questions in transcript." },
        { metric: "Pacing & Time Management", score: "4.6 / 5.0", note: "Balanced theory and hands-on coding within 75 mins." },
      ]
    : [];

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}/performance`} label="Back to Mentor Performance" />
      <PageHeader
        title="Mentor AI Rating (from Transcripts)"
        subtitle={
          mentor.aiRating !== null
            ? `${mentor.name} · Overall AI Score ${mentor.aiRating} / 5.0`
            : `${mentor.name} · Evaluation pending`
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {rubric.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No AI transcript evaluations have been generated for this mentor yet.
          </div>
        ) : (
          rubric.map((row) => (
            <div key={row.metric} className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="text-sm font-semibold text-slate-900">{row.metric}</p>
                <p className="mt-1 text-xs text-slate-500">{row.note}</p>
              </div>
              <StatusBadge label={row.score} tone="violet" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

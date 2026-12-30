import React from "react";
import { Bot, Star } from "lucide-react";
import { useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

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
          value={`${mentor.studentRating} / 5.0`}
          hint="Based on post-lecture student ratings"
          icon={<Star className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="AI Rating (Transcripts)"
          value={`${mentor.aiRating} / 5.0`}
          hint="Derived from live class transcripts"
          icon={<Bot className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <EntityNavCard
          to={`/mentors/${mentor.id}/performance/student-rating`}
          title="Mentor Student Rating"
          description="Detailed student scores & qualitative session feedback."
          meta={`${mentor.studentRating}★ average`}
          icon={<Star className="h-5 w-5" />}
          accent="blue"
        />
        <EntityNavCard
          to={`/mentors/${mentor.id}/performance/ai-rating`}
          title="Mentor AI Rating"
          description="Transcript-analyzed clarity, pacing & Q&A depth."
          meta={`${mentor.aiRating}★ AI score`}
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
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const reviews = [
    {
      id: "r1",
      student: "Ananya Chauhan",
      lecture: "Python Functions, Scope & Clean Modules",
      rating: 5,
      comment: "Very clear live debugging examples and patient Q&A.",
    },
    {
      id: "r2",
      student: "Sneha Sharma",
      lecture: "Data Structures Practice Lab",
      rating: 4.5,
      comment: "Helpful pace, liked the real-world dataset walkthrough.",
    },
  ];

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}/performance`} label="Back to Mentor Performance" />
      <PageHeader
        title="Mentor Student Rating"
        subtitle={`${mentor.name} · Overall ${mentor.studentRating} / 5.0`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {reviews.map((rev) => (
          <div key={rev.id} className="p-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">{rev.lecture}</p>
              <p className="mt-1 text-sm text-slate-600">"{rev.comment}"</p>
              <p className="mt-1.5 text-xs text-slate-400">By {rev.student}</p>
            </div>
            <StatusBadge label={`${rev.rating} ★`} tone="info" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const MentorAIRatingScreen: React.FC = () => {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { mentors } = useLmsStore();
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return <BackLink to="/mentors" label="Back to Mentor Management" />;

  const rubric = [
    { metric: "Concept Clarity & Structure", score: "4.8 / 5.0", note: "Clear step-by-step code walkthroughs." },
    { metric: "Student Q&A Engagement", score: "4.7 / 5.0", note: "Addressed 11/11 student questions in transcript." },
    { metric: "Pacing & Time Management", score: "4.6 / 5.0", note: "Balanced theory and hands-on coding within 75 mins." },
  ];

  return (
    <div className="space-y-6">
      <BackLink to={`/mentors/${mentor.id}/performance`} label="Back to Mentor Performance" />
      <PageHeader
        title="Mentor AI Rating (from Transcripts)"
        subtitle={`${mentor.name} · Overall AI Score ${mentor.aiRating} / 5.0`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {rubric.map((row) => (
          <div key={row.metric} className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{row.metric}</p>
              <p className="mt-1 text-xs text-slate-500">{row.note}</p>
            </div>
            <StatusBadge label={row.score} tone="violet" />
          </div>
        ))}
      </div>
    </div>
  );
};


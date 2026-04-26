"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";

type Metric = {
  subject_name: string;
  topic_name?: string | null;
  average_score: number;
  categorization: "weak" | "neutral" | "strong";
};

export default function DashboardPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [analytics, setAnalytics] = useState<{
    subject_overview: Metric[];
    topic_overview: Metric[];
    weak_areas: Metric[];
    strong_areas: Metric[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.push("/");
      return;
    }

    Promise.all([api.subjects(t), api.analytics(t)])
      .then(([subjectRows, analyticsRows]) => {
        setSubjects(subjectRows);
        setAnalytics(analyticsRows);
      })
      .catch(() => {
        clearToken();
        router.push("/");
      })
      .finally(() => setLoading(false));
  }, [router]);

  const subjectChartData = useMemo(
    () => (analytics?.subject_overview ?? []).map((m) => ({ name: m.subject_name, score: m.average_score })),
    [analytics]
  );

  if (loading) {
    return <main className="p-8 text-slate-700">Loading dashboard...</main>;
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl p-6 text-slate-900">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-600">Performance Overview</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em]">Student Dashboard</h1>
          <p className="mt-2 text-sm text-slate-500">A brighter analytics view for quick subject trends and next actions.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => router.push("/test")}>Start Test</Button>
          <Button
            className="bg-white text-slate-700 shadow-none ring-1 ring-slate-200 hover:bg-slate-50"
            onClick={() => {
              clearToken();
              router.push("/");
            }}
          >
            Logout
          </Button>
        </div>
      </div>

      <motion.div className="grid gap-5 md:grid-cols-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card className="md:col-span-2">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Subject Performance</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis domain={[0, 100]} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "16px",
                    color: "#0f172a",
                  }}
                />
                <Bar dataKey="score" fill="#0ea5e9" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold text-slate-900">Subjects</h2>
          <div className="space-y-2">
            {subjects.map((subject) => (
              <button
                key={subject}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-sky-200 hover:bg-sky-50"
                onClick={() => router.push(`/test?subject=${encodeURIComponent(subject)}`)}
              >
                {subject}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold text-slate-900">Weak Areas</h2>
          <div className="space-y-2">
            {(analytics?.weak_areas ?? []).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between">
                <p className="text-sm text-slate-700">
                  {m.subject_name}
                  {m.topic_name ? ` > ${m.topic_name}` : ""}
                </p>
                <Badge label={`${m.average_score}%`} tone="weak" />
              </div>
            ))}
            {(analytics?.weak_areas ?? []).length === 0 && (
              <p className="text-sm text-slate-500">No weak areas yet.</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold text-slate-900">Strong Areas</h2>
          <div className="space-y-2">
            {(analytics?.strong_areas ?? []).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between">
                <p className="text-sm text-slate-700">
                  {m.subject_name}
                  {m.topic_name ? ` > ${m.topic_name}` : ""}
                </p>
                <Badge label={`${m.average_score}%`} tone="strong" />
              </div>
            ))}
            {(analytics?.strong_areas ?? []).length === 0 && (
              <p className="text-sm text-slate-500">No strong areas yet.</p>
            )}
          </div>
        </Card>

        <Card className="md:col-span-1">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Topic Snapshot</h2>
          <div className="space-y-2">
            {(analytics?.topic_overview ?? []).slice(0, 8).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{m.subject_name} / {m.topic_name}</span>
                <Badge label={`${m.average_score}%`} />
              </div>
            ))}
          </div>
        </Card>
      </motion.div>
    </main>
  );
}

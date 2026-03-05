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
    return <main className="p-8 text-violet-100">Loading dashboard...</main>;
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl p-6 text-violet-50">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black">Student Dashboard</h1>
        <div className="flex gap-2">
          <Button onClick={() => router.push("/test")}>Start Test</Button>
          <Button className="bg-slate-800 hover:bg-slate-700" onClick={() => { clearToken(); router.push("/"); }}>
            Logout
          </Button>
        </div>
      </div>

      <motion.div className="grid gap-5 md:grid-cols-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card className="md:col-span-2">
          <h2 className="mb-4 text-lg font-bold">Subject Performance</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#312e81" />
                <XAxis dataKey="name" stroke="#c4b5fd" />
                <YAxis domain={[0, 100]} stroke="#c4b5fd" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#020617", border: "1px solid #4338ca", color: "#ede9fe" }}
                />
                <Bar dataKey="score" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold">Subjects</h2>
          <div className="space-y-2">
            {subjects.map((subject) => (
              <button
                key={subject}
                className="w-full rounded-xl border border-violet-400/25 bg-slate-900/70 px-3 py-2 text-left text-sm hover:bg-slate-900"
                onClick={() => router.push(`/test?subject=${encodeURIComponent(subject)}`)}
              >
                {subject}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold">Weak Areas</h2>
          <div className="space-y-2">
            {(analytics?.weak_areas ?? []).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between">
                <p className="text-sm">
                  {m.subject_name}
                  {m.topic_name ? ` > ${m.topic_name}` : ""}
                </p>
                <Badge label={`${m.average_score}%`} tone="weak" />
              </div>
            ))}
            {(analytics?.weak_areas ?? []).length === 0 && (
              <p className="text-sm text-violet-300">No weak areas yet.</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold">Strong Areas</h2>
          <div className="space-y-2">
            {(analytics?.strong_areas ?? []).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between">
                <p className="text-sm">
                  {m.subject_name}
                  {m.topic_name ? ` > ${m.topic_name}` : ""}
                </p>
                <Badge label={`${m.average_score}%`} tone="strong" />
              </div>
            ))}
            {(analytics?.strong_areas ?? []).length === 0 && (
              <p className="text-sm text-violet-300">No strong areas yet.</p>
            )}
          </div>
        </Card>

        <Card className="md:col-span-1">
          <h2 className="mb-4 text-lg font-bold">Topic Snapshot</h2>
          <div className="space-y-2">
            {(analytics?.topic_overview ?? []).slice(0, 8).map((m, idx) => (
              <div key={`${m.subject_name}-${m.topic_name}-${idx}`} className="flex items-center justify-between text-sm">
                <span className="truncate">{m.subject_name} / {m.topic_name}</span>
                <Badge label={`${m.average_score}%`} />
              </div>
            ))}
          </div>
        </Card>
      </motion.div>
    </main>
  );
}



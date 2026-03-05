"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, API_BASE_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";

type CurrentQuestion = {
  id: number;
  question_text: string;
  subject_name: string;
  topic_name: string;
  options: string[];
};

type AttemptReview = {
  order_index: number;
  question_text: string;
  options: string[];
  selected_option_index: number | null;
  correct_option_index: number;
  is_correct: boolean | null;
  subject_name: string;
  topic_name: string;
};

export default function TestPage() {
  const router = useRouter();
  const params = useSearchParams();

  const [token, setToken] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [subject, setSubject] = useState(params.get("subject") ?? "");
  const [topic, setTopic] = useState("");
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [question, setQuestion] = useState<CurrentQuestion | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"setup" | "active" | "completed">("setup");
  const [progress, setProgress] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [attempts, setAttempts] = useState<AttemptReview[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.push("/");
      return;
    }
    setToken(t);

    api
      .subjects(t)
      .then((rows) => {
        setSubjects(rows);
        if (!subject && rows.length > 0) setSubject(rows[0]);
      })
      .catch((err) => setError(err.message));
  }, [router, subject]);

  useEffect(() => {
    if (!token || !subject) return;
    api.topics(token, subject).then(setTopics).catch(() => setTopics([]));
  }, [token, subject]);

  async function startTest() {
    if (!token || !subject) return;
    setError(null);
    setAttempts([]);
    try {
      const res = await api.startTest(token, subject, topic || undefined);
      setSessionId(res.session_id);
      setQuestion(res.current_question);
      setProgress(1);
      setStatus("active");
    } catch (err: any) {
      setError(err.message || "Failed to start test");
    }
  }

  async function submitAnswer() {
    if (!token || sessionId === null || selected === null) return;
    setError(null);

    try {
      const res = await api.answer(token, sessionId, selected);
      setSelected(null);
      if (res.status === "completed") {
        setStatus("completed");
        setScore(res.score);
        setProgress(10);
        setQuestion(null);

        const review = await api.review(token, sessionId);
        setAttempts(review.attempts ?? []);
        return;
      }

      setProgress(res.current_index + 1);
      setQuestion(res.next_question);
    } catch (err: any) {
      setError(err.message || "Failed to submit answer");
    }
  }

  async function downloadPdf() {
    if (!token || !sessionId) return;
    const res = await fetch(`${API_BASE_URL}/pdf/study-guide/${sessionId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      setError("Could not generate PDF. Ensure wkhtmltopdf is installed.");
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `study_guide_${sessionId}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl p-6 text-violet-50">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black">Adaptive Test</h1>
        <Button className="bg-slate-800 hover:bg-slate-700" onClick={() => router.push("/dashboard")}>
          Back
        </Button>
      </div>

      {status === "setup" && (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Choose Test Scope</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <select
              className="rounded-xl border border-violet-400/30 bg-slate-900 px-3 py-2"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              className="rounded-xl border border-violet-400/30 bg-slate-900 px-3 py-2"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option value="">All topics (subject adaptive)</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={startTest}>Start 10-Question Test</Button>
        </Card>
      )}

      {status === "active" && question && (
        <Card className="space-y-4">
          <p className="text-sm text-violet-200">Question {progress} / 10</p>
          <h2 className="text-lg font-bold">{question.question_text}</h2>
          <p className="text-xs text-violet-300">
            {question.subject_name} / {question.topic_name}
          </p>

          <div className="space-y-2">
            {question.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => setSelected(i)}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  selected === i
                    ? "border-violet-400 bg-violet-500/20"
                    : "border-violet-400/20 bg-slate-900/70 hover:bg-slate-900"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <Button disabled={selected === null} onClick={submitAnswer}>
            Submit Answer
          </Button>
        </Card>
      )}

      {status === "completed" && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Test Completed</h2>
            <p>
              Your score: <span className="font-black text-violet-200">{score}%</span>
            </p>
            <div className="flex gap-2">
              <Button onClick={() => router.push("/dashboard")}>Go to Dashboard</Button>
              <Button className="bg-emerald-700 hover:bg-emerald-600" onClick={downloadPdf}>
                Download Study Guide
              </Button>
            </div>
          </Card>

          <Card className="space-y-4">
            <h3 className="text-lg font-bold">Attempt Review (Correct/Wrong)</h3>
            {attempts.length === 0 && <p className="text-sm text-violet-300">No review data available.</p>}
            <div className="space-y-3">
              {attempts.map((item) => (
                <div key={item.order_index} className="rounded-xl border border-violet-400/20 bg-slate-900/70 p-4">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm text-violet-200">Q{item.order_index + 1} • {item.subject_name} / {item.topic_name}</p>
                    <Badge label={item.is_correct ? "Correct" : "Wrong"} tone={item.is_correct ? "strong" : "weak"} />
                  </div>
                  <p className="mb-3 text-sm">{item.question_text}</p>
                  <div className="space-y-1 text-sm">
                    <p>
                      Your answer: {item.selected_option_index !== null ? item.options[item.selected_option_index] : "Not answered"}
                    </p>
                    <p className="text-emerald-300">
                      Correct answer: {item.options[item.correct_option_index]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
    </main>
  );
}



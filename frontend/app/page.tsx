"use client";

import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "register") {
        await api.register(username, password);
      }
      const token = await api.login(username, password);
      setToken(token.access_token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-10 text-slate-900">
      <motion.div
        className="grid w-full gap-6 md:grid-cols-[1.15fr_0.85fr]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-sky-200 bg-white/80 px-4 py-2 text-sm font-semibold text-sky-700 shadow-sm">
            Bright, adaptive learning for focused revision
          </div>
          <div className="space-y-5">
            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.05] tracking-[-0.04em] text-slate-900 md:text-6xl">
              Adaptive testing with a cleaner, sharper study flow.
            </h1>
            <p className="max-w-xl text-lg leading-8 text-slate-600">
              Track subject performance, route students toward the right topics, and generate instant follow-up notes
              in one bright, modern workspace.
            </p>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <Card className="border-sky-100 bg-white/92 text-slate-700">Rule-based weak and strong area detection</Card>
            <Card className="border-amber-100 bg-amber-50/80 text-slate-700">Topic-first adaptive routing by performance</Card>
            <Card className="border-emerald-100 bg-emerald-50/80 text-slate-700">10-question smart sessions with clean progress</Card>
            <Card className="border-cyan-100 bg-cyan-50/80 text-slate-700">Post-test study guide export in one click</Card>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-slate-500">
            <div>
              <p className="text-2xl font-extrabold text-slate-900">10Q</p>
              <p>Fast adaptive sessions</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">PDF</p>
              <p>Auto-generated study guides</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">Live</p>
              <p>Instant subject analytics</p>
            </div>
          </div>
        </div>

        <Card className="border-white bg-white/88 p-6 shadow-glow">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-600">Account Access</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              {mode === "login" ? "Welcome back" : "Create your learner account"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Jump into performance tracking and guided testing with a fresh dashboard experience.
            </p>
          </div>

          <div className="mb-4 flex gap-2">
            <Button
              className={mode === "login" ? "" : "bg-white text-slate-700 shadow-none ring-1 ring-slate-200 hover:bg-slate-50"}
              onClick={() => setMode("login")}
            >
              Login
            </Button>
            <Button
              className={mode === "register" ? "" : "bg-white text-slate-700 shadow-none ring-1 ring-slate-200 hover:bg-slate-50"}
              onClick={() => setMode("register")}
            >
              Register
            </Button>
          </div>

          <form className="space-y-4" onSubmit={onSubmit}>
            <input
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
            </Button>
          </form>
        </Card>
      </motion.div>
    </main>
  );
}

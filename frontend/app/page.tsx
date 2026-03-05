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
    <main className="mx-auto flex min-h-screen max-w-6xl items-center p-6 text-violet-50">
      <motion.div
        className="grid w-full gap-6 md:grid-cols-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="space-y-6">
          <h1 className="text-4xl font-black leading-tight">Adaptive Testing Platform</h1>
          <p className="max-w-lg text-violet-200">
            Granular subject and topic intelligence with adaptive practice and instant study guides.
          </p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Card className="bg-violet-600/20">Rule-based weak/strong detection</Card>
            <Card className="bg-indigo-700/20">Topic-first adaptive routing</Card>
            <Card className="bg-slate-900/70">10-question smart sessions</Card>
            <Card className="bg-purple-900/30">Post-test PDF notes</Card>
          </div>
        </div>

        <Card className="shadow-glow">
          <div className="mb-4 flex gap-2">
            <Button className={mode === "login" ? "" : "bg-slate-800 hover:bg-slate-700"} onClick={() => setMode("login")}>
              Login
            </Button>
            <Button
              className={mode === "register" ? "" : "bg-slate-800 hover:bg-slate-700"}
              onClick={() => setMode("register")}
            >
              Register
            </Button>
          </div>

          <form className="space-y-4" onSubmit={onSubmit}>
            <input
              className="w-full rounded-xl border border-violet-400/30 bg-slate-900 px-3 py-2"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              className="w-full rounded-xl border border-violet-400/30 bg-slate-900 px-3 py-2"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-rose-300">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
            </Button>
          </form>
        </Card>
      </motion.div>
    </main>
  );
}



export function Badge({ label, tone = "default" }: { label: string; tone?: "default" | "weak" | "strong" }) {
  const toneClass =
    tone === "weak"
      ? "bg-rose-500/20 text-rose-200"
      : tone === "strong"
      ? "bg-emerald-500/20 text-emerald-200"
      : "bg-violet-500/20 text-violet-200";

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${toneClass}`}>{label}</span>;
}



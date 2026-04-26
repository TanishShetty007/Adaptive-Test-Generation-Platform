export function Badge({ label, tone = "default" }: { label: string; tone?: "default" | "weak" | "strong" }) {
  const toneClass =
    tone === "weak"
      ? "bg-rose-100 text-rose-700 ring-1 ring-rose-200"
      : tone === "strong"
        ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200"
        : "bg-sky-100 text-sky-700 ring-1 ring-sky-200";

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${toneClass}`}>{label}</span>;
}

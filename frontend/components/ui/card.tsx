import { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-violet-500/25 bg-slate-950/70 p-5 shadow-[0_12px_32px_rgba(17,24,39,0.5)] backdrop-blur ${className}`}
    >
      {children}
    </div>
  );
}



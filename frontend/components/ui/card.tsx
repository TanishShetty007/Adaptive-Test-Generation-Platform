import { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_20px_60px_rgba(148,163,184,0.2)] backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

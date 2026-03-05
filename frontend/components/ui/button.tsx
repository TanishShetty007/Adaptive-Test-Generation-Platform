import { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`rounded-xl bg-gradient-to-r from-violet-600 to-indigo-700 px-4 py-2 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-indigo-600 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}



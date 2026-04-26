import { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-teal-400 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_16px_36px_rgba(14,165,233,0.24)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_42px_rgba(14,165,233,0.3)] disabled:translate-y-0 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#f8fafc",
        ink: "#0f172a",
        accent: "#0ea5e9",
        mint: "#10b981",
        warm: "#f97316"
      },
      boxShadow: {
        glow: "0 10px 40px rgba(14,165,233,0.16)"
      }
    }
  },
  plugins: [],
};

export default config;


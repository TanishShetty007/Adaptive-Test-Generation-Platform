import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Adaptive Test System",
  description: "Web-based adaptive student testing platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}



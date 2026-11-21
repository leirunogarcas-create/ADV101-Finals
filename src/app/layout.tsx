import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Day by Day — Habit Tracker",
  description:
    "Make space for the routines you want to keep. Track each day and grow at your own pace.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

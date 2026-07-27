import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeOS",
  description: "Your home, organized.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

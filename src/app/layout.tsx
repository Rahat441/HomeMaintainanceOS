import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Sidebar, TopBar } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { startOfTodayUTC } from "@/lib/format";
import { prisma } from "@/lib/prisma";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "HomeOS", template: "%s · HomeOS" },
  description: "Your home, organized.",
};

// Every page reads live data from Postgres.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [house, overdueCount, openRepairs] = await Promise.all([
    prisma.house.findFirst({ where: { deletedAt: null }, select: { name: true }, orderBy: { createdAt: "asc" } }),
    prisma.maintenanceTask.count({ where: { deletedAt: null, nextDueAt: { lt: startOfTodayUTC() } } }),
    prisma.repair.count({ where: { deletedAt: null, status: { in: ["REPORTED", "IN_PROGRESS"] } } }),
  ]);

  return (
    <html lang="en" className={inter.variable}>
      <body>
        <ToastProvider>
          <Sidebar houseName={house?.name ?? null} overdueCount={overdueCount} openRepairs={openRepairs} />
          <div className="min-w-0 lg:pl-60">
            <TopBar />
            <main className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}

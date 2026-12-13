import type { Metadata } from "next";
import AdminApp from "@/components/schedule/AdminApp";
import { schedServices } from "@/lib/schedule/services";

export const metadata: Metadata = { title: "Schedule | True North K9", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tabs = ["Day", "Week", "Month", "List", "Hours", "Time off", "+ Add"] as const;
  const tab = tabs.find((t) => t === sp.tab);
  return <main className="min-h-screen flex-1 bg-cream-100"><AdminApp services={schedServices} initialTab={tab} initialDate={sp.date} openBooking={sp.booking ? Number(sp.booking) : undefined} showPasscode={sp.backup === "1"} /></main>;
}

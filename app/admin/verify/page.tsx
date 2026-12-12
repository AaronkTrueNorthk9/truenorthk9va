import type { Metadata } from "next";
import VerifyLogin from "@/components/schedule/VerifyLogin";

export const metadata: Metadata = { title: "Sign in | True North K9", robots: { index: false, follow: false } };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <main className="min-h-screen flex-1 bg-cream-100"><VerifyLogin token={token ?? ""} /></main>;
}

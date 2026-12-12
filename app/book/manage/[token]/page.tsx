import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import ManageBooking from "@/components/schedule/ManageBooking";
import { getDb } from "@/lib/schedule/db";
import { seriesByToken } from "@/lib/schedule/core";
import { serviceById } from "@/lib/schedule/services";

export const metadata: Metadata = { title: "Manage Booking | True North K9", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rows = await seriesByToken(await getDb(), token);
  const name = rows[0] ? serviceById(rows[0].service_id)?.name ?? "" : "";
  return (
    <>
      <Nav />
      <main className="flex-1 bg-cream-100">
        <div className="site-gutter pb-20 pt-10">
          <h1 className="font-deco text-3xl text-navy-900">Your Booking</h1>
          <div className="mt-6 max-w-2xl"><ManageBooking token={token} serviceName={name} /></div>
        </div>
      </main>
      <Footer />
    </>
  );
}

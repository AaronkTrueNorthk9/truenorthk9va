import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import BookEntry from "@/components/schedule/BookEntry";
import { schedServices } from "@/lib/schedule/services";

export const metadata: Metadata = { title: "Book a Session | True North K9", description: "Pick a service and an open time with Aaron." };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const initialService = schedServices.find((s) => s.id === service)?.id ?? null;
  return (
    <>
      <Nav />
      <main className="flex-1 bg-cream-100">
        <div className="site-gutter pb-20 pt-8 sm:pt-10">
          <Link href="/get-started" className="text-sm text-navy-900/60 hover:text-gold-600">&larr; Back</Link>
          <div className="mt-8 max-w-2xl">
            <p className="font-serif text-base italic tracking-wide text-gold-600">Pick a time that works</p>
            <h1 className="mt-3 font-deco text-3xl font-normal text-navy-900 sm:text-4xl">Book a Session</h1>
            <p className="mt-4 text-base leading-relaxed text-navy-900/75">Choose a service and an open time. You&apos;ll get a confirmation right away. No payment online.</p>
            <div className="mt-8" id="booking"><BookEntry services={schedServices} initialService={initialService} startMultiDay={service === "multi-day"} /></div>
            <section id="privacy" aria-labelledby="privacy-heading" className="mt-8 rounded-2xl border border-navy-900/10 bg-cream-50 p-5 text-sm leading-relaxed text-navy-900/75">
              <h2 id="privacy-heading" className="text-base font-semibold text-navy-900">Your privacy</h2>
              <p className="mt-2">When you book, we collect your name, phone number, email, your dog&apos;s name and, if you add them, your dog&apos;s age, breed, and health issues or food allergies, plus the address or meeting spot and any notes.</p>
              <p className="mt-2">We use this only to schedule your session and to contact you about it. We never share or sell your information.</p>
              <p className="mt-2">No payment is taken online. You pay Aaron in person.</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

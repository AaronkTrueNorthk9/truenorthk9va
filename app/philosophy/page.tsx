import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Philosophy from "@/components/Philosophy";
import Footer from "@/components/Footer";
import PageCta from "@/components/PageCta";

export const metadata: Metadata = {
  title: "Aaron's Training Philosophy | True North K9",
  description:
    "How True North K9 approaches dog training: repetition, consistency, and empowering owners to build a lasting relationship with their dog.",
};

export default function PhilosophyPage() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <div className="site-gutter bg-cream-50 pt-8">
          <Link
            href="/"
            className="text-sm text-navy-900/60 transition-colors hover:text-gold-600"
          >
            &larr; Back home
          </Link>
        </div>
        <Philosophy />
        <PageCta
          heading="Put the approach into practice"
          body="Explore training options built to help you communicate clearly, practice consistently, and make progress in everyday life."
        />
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import About from "@/components/About";
import Footer from "@/components/Footer";
import PageCta from "@/components/PageCta";
import { trainer } from "@/lib/content";

export const metadata: Metadata = {
  title: "About the Trainer | True North K9",
  description: `Meet ${trainer.name}, with ${trainer.yearsExperience}+ years of experience training dogs in the Fredericksburg, VA area.`,
};

export default function AboutTrainerPage() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <div className="site-gutter bg-cream-100 pt-8">
          <Link
            href="/"
            className="text-sm text-navy-900/60 transition-colors hover:text-gold-600"
          >
            &larr; Back home
          </Link>
        </div>
        <About />
        <PageCta
          heading="Let’s build a plan for your dog"
          body="Tell Aaron what daily life looks like now and what you would like to change. Aaron will help you identify a practical next step."
        />
      </main>
      <Footer />
    </>
  );
}

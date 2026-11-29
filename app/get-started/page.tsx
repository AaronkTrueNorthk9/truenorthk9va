import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import GetStartedForm from "@/components/GetStartedForm";
import Nav from "@/components/Nav";
import { services, consultation } from "@/lib/content";

export const metadata: Metadata = {
  title: "Get Started | True North K9",
  description: "Tell True North K9 about your dog and the training or care service you need.",
};

export default async function GetStartedPage({ searchParams }: PageProps<"/get-started">) {
  const { service, offering } = await searchParams;
  const initialService = service === "training" || service === "care" ? service : null;

  const initialOffering = [...services, consultation].find((item) => item.id === offering && item.category === initialService)?.name ?? null;

  return (
    <>
      <Nav />
      <main className="flex-1 bg-cream-100">
        <div className="site-gutter pb-20 pt-8 sm:pb-24 sm:pt-10">
          <Link href="/#services" className="text-sm text-navy-900/60 transition-colors hover:text-gold-600">&larr; Back to services</Link>
          <div className="mt-10 max-w-3xl">
            <p className="font-serif text-base italic tracking-wide text-gold-600">Find Your Next Step</p>
            <h1 className="mt-3 font-deco text-3xl font-normal text-navy-900 sm:text-4xl">Get Started</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-navy-900/75">Tell Aaron what you and your dog need. Aaron will review your request, confirm availability, and recommend the right next step.</p>
          </div>
          <div className="mt-10 max-w-4xl rounded-3xl border border-navy-900/10 bg-cream-50 p-6 shadow-[0_24px_70px_rgba(10,14,26,0.06)] sm:p-10">
            <GetStartedForm key={`${initialService ?? "choose"}:${initialOffering ?? ""}`} initialService={initialService} initialOffering={initialOffering} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

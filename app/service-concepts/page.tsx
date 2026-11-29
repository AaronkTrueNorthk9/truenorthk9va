import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { ServiceGuide, ServiceSelector, ServiceMenu } from "./layouts";

export const metadata: Metadata = {
  title: "Service Layout Previews | True North K9",
  robots: { index: false, follow: false },
};

export default async function ServiceConceptsPage({ searchParams }: PageProps<"/service-concepts">) {
  const { view } = await searchParams;
  const selected = view === "selector" || view === "menu" ? view : "guide";

  return (
    <>
      <Nav />
      <main className="flex-1">
        <div className="site-gutter bg-cream-100 pb-10 pt-10 sm:pb-12 sm:pt-14">
          <div className="max-w-6xl">
            <Link href="/#services" className="text-sm text-navy-900/70 hover:text-navy-900">&larr; Back to current services</Link>
            <h1 className="mt-8 font-serif text-3xl text-navy-900">Service layout previews</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-900/70">
              Three working alternatives. Use the options below to compare layouts.
              Book Now opens the existing intake form with the service selected.
            </p>
            <nav aria-label="Service layout examples" className="mt-7 flex flex-wrap gap-3">
              {[
                { id: "guide", label: "Service guide", detail: "See every service at a glance" },
                { id: "selector", label: "Service selector", detail: "Explore one service at a time" },
                { id: "menu", label: "Service menu", detail: "Compare prices, expand the details" },
              ].map((option) => (
                <Link
                  key={option.id}
                  href={`/service-concepts?view=${option.id}`}
                  scroll={false}
                  aria-current={selected === option.id ? "page" : undefined}
                  className={`min-w-60 rounded-xl border px-5 py-4 no-underline transition-colors ${selected === option.id ? "border-navy-900 bg-navy-900 text-cream-50" : "border-navy-900/20 text-navy-900 hover:border-gold-600"}`}
                >
                  <span className="block text-base font-semibold">{option.label}</span>
                  <span className={`mt-1 block text-sm ${selected === option.id ? "text-cream-100/75" : "text-navy-900/65"}`}>{option.detail}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {selected === "guide" ? <ServiceGuide /> : selected === "selector" ? <ServiceSelector /> : <ServiceMenu />}
      </main>
      <Footer />
    </>
  );
}

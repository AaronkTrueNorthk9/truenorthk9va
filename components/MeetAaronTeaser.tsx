import Image from "next/image";
import Link from "next/link";
import { trainer } from "@/lib/content";

export default function MeetAaronTeaser() {
  return (
    <section className="site-gutter section-space bg-navy-900 text-cream-50">
      <div className="grid max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-16">
        <div className="relative aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-2xl">
          <Image
            src="/images/aaron-working-with-dog.webp"
            alt="Aaron Busby working with a dog"
            fill
            sizes="(min-width: 640px) 420px, calc(100vw - 48px)"
            className="object-cover"
          />
        </div>
        <div className="max-w-xl">
          <p className="font-serif text-base italic tracking-wide text-gold-400">
            Meet Your Trainer
          </p>
          <h2 className="mt-3 font-deco text-3xl font-normal sm:text-4xl">
            Clear guidance{" "}
            <span className="text-gold-400">starts with trust</span>
          </h2>
          <p className="mt-6 text-base leading-relaxed text-cream-100/80">
            {trainer.name} brings more than {trainer.yearsExperience} years of
            experience working with dogs of different ages, breeds, and
            temperaments. Every plan begins with the dog and family in front of
            him.
          </p>
          <Link
            href="/about-the-trainer"
            className="mt-8 inline-flex min-h-11 items-center rounded-full border border-gold-400/70 px-6 py-3 text-sm text-cream-50 transition-colors hover:bg-gold-400 hover:text-navy-950"
          >
            Meet Aaron
          </Link>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";

type PageCtaProps = {
  heading: string;
  body: string;
};

export default function PageCta({ heading, body }: PageCtaProps) {
  return (
    <section className="site-gutter section-space bg-navy-900 text-cream-50">
      <div className="max-w-3xl">
        <p className="font-serif text-base italic tracking-wide text-gold-400">
          Your Next Step
        </p>
        <h2 className="mt-3 font-deco text-3xl font-normal sm:text-4xl">
          {heading}
        </h2>
        <p className="mt-5 max-w-xl leading-relaxed text-cream-100/75">{body}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/#services"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-gold-500 px-7 py-3 text-sm text-navy-950 transition-colors hover:bg-gold-400"
          >
            Get Started
          </Link>
          <Link
            href="/#services"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-cream-50/30 px-7 py-3 text-sm transition-colors hover:border-gold-400 hover:text-gold-400"
          >
            Explore Services
          </Link>
        </div>
      </div>
    </section>
  );
}

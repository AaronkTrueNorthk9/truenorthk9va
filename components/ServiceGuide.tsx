import Link from "next/link";
import { services, consultation, type Service } from "@/lib/content";
import { bookHref } from "@/lib/schedule/services";

export const groups = [
  { category: "training", title: "Training", description: "Courses and private sessions with Aaron" },
  { category: "care", title: "Dog sitting & visits", description: "Walks and care in your home while you are away" },
];

export const schedules: Record<string, string> = {
  "puppy-foundation": "8 weeks · 1 hour each week",
  "expanded-obedience": "8 weeks · 1 hour each week",
  "canine-good-citizen": "3 weeks · 1 hour each week",
  "cgc-test": "30 minutes",
  "private-training": "One-on-one · 1-hour session",
  "30-minute-visit": "30-minute home visit",
  "1-hour-visit": "1-hour walk and visit",
  "multi-day-sitting": "Multiple daily visits",
};

export function Price({ service, compact = false }: { service: Service; compact?: boolean }) {
  return (
    <div>
      <p className={`${service.price ? (compact ? "text-2xl sm:text-3xl" : "text-4xl sm:text-5xl") : (compact ? "max-w-44 text-xl" : "max-w-44 text-2xl")} font-semibold tracking-tight text-navy-900 tabular-nums`}>
        {service.price?.replace(" per hour", "") ?? "Contact for pricing"}
      </p>
      {service.price && (
        <p className="mt-2 text-sm text-navy-900/65">
          {service.id === "multi-day-sitting" ? "per visit (3+ days)" : service.category === "care" ? "per visit" : service.id === "private-training" ? "per hour" : service.id === "cgc-test" ? "per test" : "complete course"}
        </p>
      )}
    </div>
  );
}

export function BookNow({ service }: { service: Service }) {
  return (
    <Link
      href={bookHref(service.id, service.category)}
      aria-label={`Book Now: ${service.name}`}
      className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold-500 px-7 py-3 text-sm font-semibold text-navy-950 no-underline transition-colors hover:bg-gold-400 hover:no-underline"
    >
      Book Now
    </Link>
  );
}

export function ServiceDetails({ service }: { service: Service }) {
  return (
    <div>
      <p className="max-w-2xl text-base leading-relaxed text-navy-900/80">
        {service.description.replace(/ (Topics|Visits) include:$/, "")}
      </p>
      {service.bullets && (
        <ul className="mt-5 gap-x-7 text-sm leading-relaxed text-navy-900/80 sm:columns-2">
          {service.bullets.map((bullet) => (
            <li key={bullet} className="mb-3 flex break-inside-avoid items-start gap-3">
              <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0 fill-none stroke-gold-600 stroke-2"><path d="m4 10 4 4 8-8" /></svg>
              {bullet}
            </li>
          ))}
        </ul>
      )}
      {service.link && (
        <a
          href={service.link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-block text-sm font-medium text-navy-900 underline underline-offset-4 hover:text-gold-600"
        >
          {service.link.label}
        </a>
      )}
      {service.publicPlaceNote && (
        <p className="mt-4 rounded-xl border border-gold-600/40 bg-gold-400/10 px-4 py-3 text-sm leading-relaxed text-navy-900/85">{service.publicPlaceNote}</p>
      )}
    </div>
  );
}

export function ServiceGuide() {
  return (
    <section id="services" className="site-gutter section-space bg-cream-50" aria-labelledby="guide-heading">
      <div className="max-w-6xl">
        <div className="max-w-2xl">
          <h2 id="guide-heading" className="font-deco text-4xl text-navy-900 sm:text-5xl">Dog training &amp; care</h2>
          <p className="mt-5 text-base leading-relaxed text-navy-900/75">Compare training courses, private sessions, and home visits. Aaron will confirm availability after reviewing your booking inquiry.</p>
        </div>
        <div className="mt-12 space-y-14">
          {groups.map((group) => (
            <div key={group.category}>
              <div className="rounded-t-xl bg-navy-900 px-6 py-6 text-cream-50 sm:px-8">
                <h3 className="font-serif text-2xl">{group.title}</h3>
                <p className="mt-2 text-sm text-cream-100/75">{group.description}</p>
              </div>
              <div className="divide-y divide-navy-900/15 rounded-b-xl border-x border-b border-navy-900/15 bg-cream-50 px-6 sm:px-8">
                {services.filter((service) => service.category === group.category).map((service) => (
                  <article key={service.id} className="grid gap-6 py-9 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_10rem] xl:gap-8">
                    <div>
                      <h4 className="max-w-sm font-serif text-2xl leading-snug text-navy-900">{service.name}</h4>
                      <p className="mt-3 text-sm font-medium leading-relaxed text-navy-900/65">{schedules[service.id]}</p>
                    </div>
                    <div className="order-3 xl:order-2"><ServiceDetails service={service} /></div>
                    <div className="order-2 flex flex-wrap items-center justify-between gap-6 border-t border-navy-900/10 pt-5 xl:order-3 xl:flex-col xl:items-start xl:justify-start xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
                      <Price service={service} compact />
                      <BookNow service={service} />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
        <aside aria-labelledby="consultation-heading" className="mt-14 rounded-xl border border-gold-600/40 bg-cream-100 px-6 sm:px-8">
          <div className="grid gap-6 py-9 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_10rem] xl:gap-8">
            <div className="xl:col-span-2">
              <h3 id="consultation-heading" className="font-serif text-2xl leading-snug text-navy-900">{consultation.description}</h3>
              <p id="consultation-credit" className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-900/75">*{consultation.credit}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-6 border-t border-navy-900/10 pt-5 xl:flex-col xl:items-start xl:justify-start xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
              <div>
                <p className="text-2xl font-semibold tracking-tight text-navy-900 tabular-nums sm:text-3xl">{consultation.price}*</p>
                <p className="mt-2 text-sm text-navy-900/65">1 hour</p>
              </div>
              <Link href="/book?service=consult" aria-describedby="consultation-credit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold-500 px-4 py-3 text-sm font-semibold text-navy-950 no-underline transition-colors hover:bg-gold-400 hover:no-underline">
                Book a Consult
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}


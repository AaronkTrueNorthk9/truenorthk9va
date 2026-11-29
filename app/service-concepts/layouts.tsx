"use client";

import { useState } from "react";
import { services } from "@/lib/content";
import { groups, schedules, Price, BookNow, ServiceDetails } from "@/components/ServiceGuide";

export { ServiceGuide } from "@/components/ServiceGuide";

export function ServiceSelector() {
  const [selectedId, setSelectedId] = useState(services[0].id);
  const service = services.find((item) => item.id === selectedId)!;

  return (
    <section className="site-gutter section-space bg-navy-900" aria-labelledby="selector-heading">
      <div className="max-w-6xl">
        <h2 id="selector-heading" className="font-deco text-4xl text-cream-50 sm:text-5xl">Dog training &amp; care</h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-cream-100/75">Select a service to see what is included. Aaron will confirm availability after reviewing your booking inquiry.</p>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] xl:gap-10">
          <div>
            <div className="lg:hidden">
              <label htmlFor="preview-service" className="mb-3 block text-sm font-semibold text-cream-50">Choose a service</label>
              <select id="preview-service" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="min-h-12 w-full rounded-lg border border-gold-400 bg-cream-50 px-3 py-3 text-base text-navy-900">
                {groups.map((group) => (
                  <optgroup key={group.category} label={group.title}>
                    {services.filter((item) => item.category === group.category).map((item) => <option key={item.id} value={item.id}>{item.name} — {item.price ?? "Contact for pricing"}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="hidden space-y-8 lg:block">
              {groups.map((group) => (
                <div key={group.category}>
                  <h3 className="mb-3 font-serif text-xl text-cream-50">{group.title}</h3>
                  <div className="space-y-2">
                    {services.filter((item) => item.category === group.category).map((item) => (
                      <button key={item.id} type="button" aria-pressed={item.id === selectedId} aria-controls="service-preview-details" onClick={() => setSelectedId(item.id)} className={`flex min-h-16 w-full items-start justify-between gap-4 rounded-lg border px-4 py-4 text-left transition-colors ${item.id === selectedId ? "border-gold-400 bg-gold-400 text-navy-950" : "border-cream-50/15 text-cream-50 hover:border-gold-400/60 hover:bg-cream-50/5"}`}>
                        <span className="text-sm font-semibold leading-relaxed">{item.name}</span>
                        <span className="shrink-0 pt-0.5 text-sm font-semibold">{item.price?.replace(" per hour", "/hr") ?? "Contact"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <article id="service-preview-details" aria-labelledby="selected-service-name" className="rounded-2xl bg-cream-50 p-6 sm:p-9">
            <div className="border-b border-navy-900/15 pb-7" aria-live="polite" aria-atomic="true">
              <p className="text-sm font-semibold text-navy-900/60">{service.category === "training" ? "Training" : "Dog sitting & visits"}</p>
              <h3 id="selected-service-name" className="mt-3 font-serif text-3xl leading-snug text-navy-900 sm:text-4xl">{service.name}</h3>
              <p className="mt-4 text-sm text-navy-900/65">{schedules[service.id]}</p>
            </div>
            <div className="py-7"><ServiceDetails service={service} /></div>
            <div className="flex flex-wrap items-center justify-between gap-6 border-t border-navy-900/15 pt-7">
              <Price service={service} />
              <BookNow service={service} />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}


export function ServiceMenu() {
  return (
    <section className="site-gutter section-space bg-cream-50" aria-labelledby="menu-heading">
      <div className="max-w-6xl">
        <div className="max-w-2xl">
          <h2 id="menu-heading" className="font-deco text-4xl text-navy-900 sm:text-5xl">Dog training &amp; care</h2>
          <p className="mt-5 text-base leading-relaxed text-navy-900/75">Compare services and prices below, or open a service to see what is included. Aaron will confirm availability after reviewing your booking inquiry.</p>
        </div>
        <div className="mt-12 space-y-12">
          {groups.map((group) => (
            <div key={group.category}>
              <div className="border-b-2 border-gold-500 pb-5">
                <h3 className="font-serif text-2xl text-navy-900">{group.title}</h3>
                <p className="mt-2 text-sm text-navy-900/65">{group.description}</p>
              </div>
              <div className="divide-y divide-navy-900/15">
                {services.filter((service) => service.category === group.category).map((service) => (
                  <article key={service.id} className="py-7 sm:py-8">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-5 xl:grid-cols-[minmax(0,1fr)_12rem_auto]">
                      <div className="col-span-2 xl:col-span-1">
                        <h4 className="font-serif text-2xl leading-snug text-navy-900">{service.name}</h4>
                        <p className="mt-2 text-sm text-navy-900/65">{schedules[service.id]}</p>
                      </div>
                      <Price service={service} />
                      <div className="justify-self-end"><BookNow service={service} /></div>
                    </div>
                    <details className="group mt-5">
                      <summary aria-label={`Details: ${service.name}`} className="inline-flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-md pr-4 text-sm font-semibold text-navy-900 transition-colors hover:text-gold-600 [&::-webkit-details-marker]:hidden">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-2 transition-transform group-open:rotate-180"><path d="m5 8 5 5 5-5" /></svg>
                        <span className="group-open:hidden">View details</span>
                        <span className="hidden group-open:inline">Hide details</span>
                      </summary>
                      <div className="mt-3 max-w-3xl border-l-2 border-gold-500 py-2 pl-5 sm:pl-7">
                        <ServiceDetails service={service} />
                      </div>
                    </details>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { testimonials } from "@/lib/content";

export default function Testimonials() {
  const track = useRef<HTMLDivElement>(null);
  function scrollReviews(direction: number) {
    const element = track.current;
    const card = element?.firstElementChild;
    if (!element || !card) return;
    const end = element.scrollWidth - element.clientWidth;
    const step = card.getBoundingClientRect().width + 24;
    const next = direction > 0 && element.scrollLeft >= end - 1
      ? 0
      : direction < 0 && element.scrollLeft <= 1
        ? end
        : element.scrollLeft + direction * step;
    element.scrollTo({
      left: next,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section id="reviews" className="site-gutter section-space overflow-hidden bg-cream-100">
      <div className="max-w-5xl">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-3">
          <p className="self-center font-serif text-base italic tracking-wide text-gold-600">
            What Owners Say
          </p>
          <h2 id="reviews-heading" className="col-span-2 row-start-2 font-deco sm:col-span-1 text-3xl font-normal text-navy-900 sm:text-4xl">
            Real relationships, <span className="text-gold-600">real results</span>
          </h2>
          <div className="col-start-2 row-start-1 flex shrink-0 justify-end gap-3 sm:row-span-2 sm:self-end">
            {[-1, 1].map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={direction < 0 ? "Previous review" : "Next review"}
                aria-controls="review-carousel"
                onClick={() => scrollReviews(direction)}
                className="flex size-12 items-center justify-center rounded-full border border-gold-600 text-navy-900 transition-colors hover:bg-gold-400"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className={`size-5 fill-none stroke-current stroke-2 ${direction < 0 ? "rotate-180" : ""}`}>
                  <path d="M4 12h16m-6-6 6 6-6 6" />
                </svg>
              </button>
            ))}
          </div>
        </div>
        <div
          ref={track}
          id="review-carousel"
          role="region"
          aria-labelledby="reviews-heading"
          aria-roledescription="carousel"
          tabIndex={0}
          className="mt-6 flex snap-x snap-mandatory items-stretch gap-6 overflow-x-auto overscroll-x-contain pb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-600"
        >
          {testimonials.map((t, i) => (
            <blockquote
              key={i}
              className="flex w-full shrink-0 flex-col snap-start rounded-2xl border border-navy-900/10 bg-white p-6 sm:p-8 lg:w-[calc((100%-1.5rem)/2)]"
            >
              <div role="img" aria-label="5 out of 5 stars" className="mb-4 flex gap-1 text-gold-600">
                {Array.from({ length: 5 }, (_, star) => (
                  <svg key={star} aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
                    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.91-1.01L12 2Z" />
                  </svg>
                ))}
              </div>
              <p className="flex-1 text-base italic leading-relaxed text-navy-900/70">
                &ldquo;{t.quote}&rdquo;
              </p>
              <footer className="mt-4 flex items-baseline justify-between gap-2 text-xs font-semibold tracking-wide text-gold-600">
                <span className="text-base sm:text-lg">{t.author}</span>
                <span className="text-navy-900/55">{t.date}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

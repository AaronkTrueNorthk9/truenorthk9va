import Image from "next/image";
import { trainer } from "@/lib/content";

export default function About() {
  return (
    <section id="about" className="site-gutter section-space bg-cream-100">
      <div className="grid max-w-6xl items-start gap-12 lg:grid-cols-2">
        <div className="relative aspect-[4/5] w-full max-w-[380px] justify-self-center overflow-hidden rounded-2xl lg:justify-self-start">
          <Image
            src="/images/meet-your-trainer.webp"
            alt="Aaron Busby with a dog outdoors"
            fill
            priority
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 380px, calc(100vw - 48px)"
            className="object-cover"
          />
        </div>
        <div>
          <h2 className="font-deco text-3xl font-normal text-navy-900 sm:text-4xl">
            {trainer.name}
          </h2>
          <p className="mt-2 text-sm text-gold-600">
            {trainer.yearsExperience}+ Years Experience
          </p>
          <p className="mt-6 text-base leading-relaxed text-navy-900/80">
            {trainer.bio}
          </p>
          <div className="mt-10 text-center">
            <h3 className="font-serif text-lg font-normal text-navy-900">
              Credentials
            </h3>
            <div className="mt-6 grid grid-cols-2 items-start justify-items-center gap-4 sm:gap-10">
              <figure className="flex flex-col items-center">
                <div className="flex h-36 items-end sm:h-48">
                  <Image
                    src="/images/pet-red-cross.png"
                    alt=""
                    width={586}
                    height={594}
                    className="h-auto w-24 rounded-2xl sm:w-32"
                  />
                </div>
                <figcaption className="mt-3 w-full text-sm font-semibold text-navy-900/80">
                  <span className="flex min-h-10 items-start justify-center">
                    Pet CPR
                  </span>
                  <span className="flex items-center justify-center gap-1.5">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-4 w-4 shrink-0 text-emerald-600"
                    >
                      <circle cx="10" cy="10" r="9" fill="currentColor" />
                      <path
                        d="m5.75 10.2 2.65 2.65 5.85-5.85"
                        fill="none"
                        stroke="white"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                    Certified
                  </span>
                </figcaption>
              </figure>
              <figure className="flex flex-col items-center">
                <div className="flex h-36 items-end sm:h-48">
                  <Image
                    src="/images/canine-good-citizen.png"
                    alt="Canine Good Citizen Evaluator"
                    width={614}
                    height={696}
                    className="h-auto w-32 sm:w-40"
                  />
                </div>
                <figcaption className="mt-3 w-full text-sm font-semibold text-navy-900/80">
                  <span className="flex min-h-10 items-start justify-center">
                    Canine Good Citizen Evaluator
                  </span>
                  <span className="flex items-center justify-center gap-1.5">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-4 w-4 shrink-0 text-emerald-600"
                    >
                      <circle cx="10" cy="10" r="9" fill="currentColor" />
                      <path
                        d="m5.75 10.2 2.65 2.65 5.85-5.85"
                        fill="none"
                        stroke="white"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                    Certified
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

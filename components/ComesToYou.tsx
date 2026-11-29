import Image from "next/image";
import { comesToYou } from "@/lib/content";

export default function ComesToYou() {
  return (
    <section id="training-that-comes-to-you" className="site-gutter section-space bg-cream-100">
      <div className="grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
        <div className="max-w-xl">
          <p className="font-serif text-base italic tracking-wide text-gold-600">
            In-Home &amp; Real-World Training
          </p>
          <h2 className="mt-3 font-deco text-3xl font-normal text-navy-900 sm:text-4xl">
            Training That <span className="text-gold-600">Comes To You</span>
          </h2>
          <p className="mt-6 text-base leading-relaxed text-navy-900/80">
            {comesToYou.body}
          </p>
          <p className="mt-8 max-w-lg border-l-2 border-gold-500 pl-5 font-serif text-lg italic leading-relaxed text-navy-900">
            {comesToYou.closing}
          </p>
        </div>
        <div className="relative aspect-[4/5] w-full max-w-[520px] justify-self-center overflow-hidden rounded-2xl lg:justify-self-end">
          <Image
            src="/images/in-home-training.webp"
            alt="Aaron guiding a client through an in-home training session"
            fill
            sizes="(min-width: 1024px) 520px, calc(100vw - 48px)"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}

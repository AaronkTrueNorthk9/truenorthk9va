import Image from "next/image";

export default function RegionalStory() {
  return (
    <section aria-labelledby="service-area-heading" className="site-gutter section-space bg-navy-900">
      <div className="max-w-6xl">
        <div className="max-w-3xl">
          <h2 id="service-area-heading" className="font-deco text-3xl font-normal text-cream-50 sm:text-4xl">
            Serving Fredericksburg, Stafford, and Spotsylvania
          </h2>
          <p className="mt-6 text-base leading-relaxed text-cream-100/80">
            Aaron provides dog training and sitting visits in Fredericksburg,
            Stafford, and Spotsylvania, Virginia. Training takes place in clients’
            homes and other local settings where dogs can practice everyday skills.
          </p>
        </div>
        <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl sm:aspect-[2/1]">
          <Image
            src="/images/region.webp"
            alt="Aaron and a dog overlooking the Virginia mountains"
            fill
            sizes="(min-width: 1440px) 1152px, (min-width: 1024px) calc(100vw - 288px), (min-width: 768px) calc(100vw - 242px), (min-width: 640px) calc(100vw - 80px), calc(100vw - 48px)"
            className="object-cover object-[center_32%]"
          />
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import ContactForm from "@/components/ContactForm";
import { business } from "@/lib/content";

export default function Footer() {
  return (
    <footer id="contact" className="site-gutter section-space bg-navy-900">
      <div className="grid max-w-4xl gap-16 lg:grid-cols-2">
        <div>
          <p className="font-serif text-base italic tracking-wide text-gold-400">
            Get In Touch
          </p>
          <h2 className="mt-3 font-deco text-3xl font-normal text-cream-50">
            Give your dog direction
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-cream-100/75">
            Have questions or not sure what service is right for you? Send Aaron a
            message.
          </p>
          <dl className="mt-8 space-y-2 text-sm text-cream-100/75">
            <div className="flex gap-2">
              <dt className="shrink-0 text-cream-50">Email:</dt>
              <dd className="break-all"><a href={`mailto:${business.email}`}>{business.email}</a></dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0 text-cream-50">Service Area:</dt>
              <dd>{business.serviceArea.join(", ")}, VA</dd>
            </div>
          </dl>
        </div>
        <ContactForm />
      </div>
      <div className="mt-20 flex max-w-4xl flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-cream-100/50 sm:flex-row">
        <div className="flex items-center gap-2">
          <Image
            src="/logo-dog-silhouette-creamv3.svg"
            alt={business.name}
            width={24}
            height={24}
          />
          <span>
            &copy; {new Date().getFullYear()} {business.name}. All rights reserved.
          </span>
        </div>
        <span>{business.domain}</span>
      </div>
    </footer>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import { business } from "@/lib/content";
import { SPLASH_HEIGHT_RATIO } from "@/lib/constants";
import { useCappedScrollRatio } from "@/lib/useScrollProgress";
import { useViewport } from "@/lib/useViewport";

const links = [
  { href: "/#services", label: "Services and Pricing" },
  { href: "/about-the-trainer", label: "Meet Your Trainer" },
  { href: "/philosophy", label: "Training Philosophy" },
  { href: "/book?service=consult", label: "Book a Consult" },
  { href: "/#services", label: "Get Started" },
];

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menu.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);
  const viewport = useViewport();
  const nativeScrollAnimation =
    viewport.mounted &&
    pathname === "/" &&
    viewport.width < 768 &&
    CSS.supports("animation-timeline: scroll()");
  const scrollRange = Math.max(1, viewport.height * SPLASH_HEIGHT_RATIO);
  const scrollRatio = useCappedScrollRatio(
    scrollRange,
    1.14,
    !nativeScrollAnimation,
  );
  const reduceMotion =
    viewport.mounted &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealProgress =
    reduceMotion
      ? 1
      : pathname === "/" && viewport.mounted
      ? Math.max(0, Math.min(1, (scrollRatio - 1) / 0.14))
      : pathname === "/"
        ? 0
        : 1;
  const revealEase = revealProgress * (2 - revealProgress);
  const revealStyle = {
    opacity: revealEase,
    transform: `translate3d(0, ${(1 - revealEase) * -12}px, 0)`,
    visibility: revealProgress === 0 ? ("hidden" as const) : ("visible" as const),
    pointerEvents: revealProgress < 0.95 ? ("none" as const) : ("auto" as const),
    willChange: revealProgress < 1 ? "transform, opacity" : "auto",
  };

  return (
    <>
      <Logo />
      <header className="sticky top-0 z-50 bg-navy-950">
        <div className="mx-auto flex h-24 max-w-[1632px] items-center justify-between gap-4 pl-[104px] pr-4 sm:pl-[120px] sm:pr-6 md:h-[144px] md:gap-8 md:pl-[210px] md:pr-8 lg:pl-[240px] lg:pr-12">
          <Link
            href="/#top"
            aria-hidden={pathname === "/"}
            tabIndex={pathname === "/" ? -1 : undefined}
            className={`hidden h-[45px] min-w-0 lg:block ${pathname === "/" ? "invisible" : ""}`}
          >
            <Image
              src="/truenorthstraighttext-cropped.svg"
              alt={business.name}
              width={1408}
              height={130}
              priority
              unoptimized
              className="h-full w-auto -translate-x-[4.52%]"
            />
          </Link>
          <nav
            className={`hidden items-center gap-6 2xl:flex ${nativeScrollAnimation ? "native-nav-reveal" : ""}`}
            style={nativeScrollAnimation ? undefined : revealStyle}
          >
            {links.slice(0, -1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-base font-medium text-cream-100/80 transition-colors hover:text-gold-400"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div
            ref={menu}
            className={`relative ml-auto inline-flex shrink-0 2xl:hidden ${nativeScrollAnimation ? "native-nav-reveal" : ""}`}
            style={nativeScrollAnimation ? undefined : revealStyle}
          >
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-cream-50/25 px-4 text-base text-cream-50 transition-colors hover:border-gold-400 hover:text-gold-400"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
            {menuOpen && (
              <nav
                id="mobile-navigation"
                className="absolute right-0 top-full mt-3 w-64 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-var(--header-height)-1rem)] overflow-y-auto rounded-xl border border-cream-50/15 bg-navy-950 p-2 shadow-xl"
              >
                <div className="flex flex-col">
                  {links.map((link) => (

          <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-cream-100/85 no-underline transition-colors hover:bg-cream-50/10 hover:text-gold-400 hover:no-underline"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        )}          </div>
          <Link
            href="/#services"
            className={`hidden min-h-11 shrink-0 items-center rounded-full bg-gold-500 px-6 py-2 text-base font-medium text-navy-950 transition-colors hover:bg-gold-400 lg:inline-flex 2xl:ml-auto ${nativeScrollAnimation ? "native-nav-reveal" : ""}`}
            style={nativeScrollAnimation ? undefined : revealStyle}
          >
            Get Started
          </Link>
        </div>
      </header>
    </>
  );
}

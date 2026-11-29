"use client";

import Link from "next/link";
import { mission, heroQuote } from "@/lib/content";
import { useCappedScrollRatio } from "@/lib/useScrollProgress";
import {
  SPLASH_HEIGHT_RATIO,
  easeSplashProgress,
} from "@/lib/constants";
import { useViewport } from "@/lib/useViewport";
import AnimatedTagline from "@/components/AnimatedTagline";

export default function Hero() {
  const viewport = useViewport();
  const nativeScrollAnimation =
    viewport.mounted &&
    viewport.width < 768 &&
    CSS.supports("animation-timeline: scroll()");
  const scrollRange = Math.max(1, viewport.height * SPLASH_HEIGHT_RATIO);
  const scrollRatio = useCappedScrollRatio(
    scrollRange,
    viewport.width < 768 ? 1 : 1.59,
    !nativeScrollAnimation,
  );
  const progress = Math.min(scrollRatio, 1);
  const ease = easeSplashProgress(progress);
  const directionEmphasis = Math.max(
    0,
    Math.min(1, (scrollRatio - 1.14) / 0.45),
  );
  const mobileTitleProgress = Math.max(
    0,
    Math.min(1, (progress - 0.76) / 0.24),
  );
  const mobileTitleReveal =
    mobileTitleProgress * mobileTitleProgress * (3 - 2 * mobileTitleProgress);
  // Keep the next section below the viewport through the final Direction animation:
  // 100vh viewport + (0.85 × 1.59 × 100vh) animation travel, less the header.
  return (
    <section id="top" className="site-gutter relative overflow-x-clip bg-navy-950 md:min-h-[calc(235.15vh-var(--header-height))]">
      <div
        className="hero-splash-spacer h-[85svh] md:h-[68svh]"
        aria-hidden="true"
      />
      <div
        className={`hero-content sticky top-24 max-w-6xl pb-24 pt-8 sm:pt-10 md:top-[200px] ${nativeScrollAnimation ? "native-hero-content" : ""}`}
        style={
          nativeScrollAnimation
            ? undefined
            : {
                opacity: ease,
                transform: `translate3d(0, ${(1 - ease) * 24}px, 0)`,
                willChange: progress < 1 ? "transform, opacity" : "auto",
              }
        }
      >
        <h1 className="sr-only">
          Give Your Dog Direction.
        </h1>
        <div
          aria-hidden="true"
          className={`hero-title aspect-[1287.52/294.745] max-w-full ${nativeScrollAnimation ? "native-hero-title" : ""}`}
          style={
            nativeScrollAnimation
              ? { width: "calc(clamp(2.4rem, 6vw, 3.375rem) * 8.047)" }
              : {
                  width: "calc(clamp(2.4rem, 6vw, 3.375rem) * 8.047)",
                  opacity:
                    viewport.width < 768
                      ? mobileTitleReveal
                      : progress >= 0.98
                        ? 1
                        : 0,
                }
          }
        >
          <AnimatedTagline
            progress={1}
            cropped
            directionEmphasis={
              nativeScrollAnimation
                ? 0
                : viewport.width < 768
                  ? 1
                  : directionEmphasis
            }
            nativeEmphasis={nativeScrollAnimation}
          />
        </div>
        <p className="mt-6 max-w-xl font-serif text-lg italic text-white">
          {heroQuote}
        </p>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream-100/85">
          {mission}
        </p>
        <p className="mt-6 font-serif text-base italic tracking-wide text-gold-400">
          Fredericksburg &middot; Stafford &middot; Spotsylvania, VA
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          <Link
            href="/#services"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-gold-500 px-7 py-3 text-sm text-navy-950 transition-colors hover:bg-gold-400"
          >
            Get Started
          </Link>
          <a
            href="#services"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-cream-50/30 px-7 py-3 text-center text-sm text-cream-50 transition-colors hover:border-gold-400 hover:text-gold-400"
          >
            Explore Services
          </a>
        </div>
      </div>
      <div className="h-[60svh] md:h-[40vh]" aria-hidden="true" />
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { business } from "@/lib/content";
import { useCappedScrollRatio } from "@/lib/useScrollProgress";
import {
  HERO_DESKTOP_TOP_PADDING,
  HERO_STICKY_TOP,
  SPLASH_HEIGHT_RATIO,
  easeSplashProgress,
} from "@/lib/constants";
import AnimatedTagline from "@/components/AnimatedTagline";
import AnimatedWordmark from "@/components/AnimatedWordmark";
import { useViewport } from "@/lib/useViewport";

const HEADER_HEIGHT = 144;

const ARTBOARD_SIZE = 1680;
const STRAIGHT_CROP = { x: 87.2, y: 718, width: 1408.16, height: 129.6 };
const STRAIGHT_VISIBLE_LEFT = 150.84;

// Measured directly from the rendered nav title <Image> at 45px font size
// (left edge sits exactly at the gutter, vertical center at header/2).
const NAV_TITLE_IMAGE_WIDTH_AT_45 = 488.9;

function getHeaderOffset(viewportWidth: number) {
  return viewportWidth >= 1632
    ? Math.max(0, (document.documentElement.clientWidth - 1632) / 2)
    : 0;
}

function getEndMetrics(viewportWidth: number) {
  if (viewportWidth >= 1024) return { size: 168, left: 20 + getHeaderOffset(viewportWidth), top: 20 };
  if (viewportWidth >= 768) return { size: 144, left: 20, top: 20 };
  if (viewportWidth >= 640) return { size: 88, left: 16, top: 16 };
  return { size: 72, left: 12, top: 12 };
}

function getHeaderHeight(viewportWidth: number) {
  return viewportWidth >= 768 ? HEADER_HEIGHT : 96;
}

function getNavTitleTarget(viewportWidth: number) {
  const gutter =
    viewportWidth >= 1024
      ? 240 + getHeaderOffset(viewportWidth)
      : viewportWidth >= 768
        ? 210
        : viewportWidth >= 640
          ? 120
          : 104;
  const preferredWidth =
    viewportWidth >= 1024
      ? NAV_TITLE_IMAGE_WIDTH_AT_45
      : viewportWidth >= 640
        ? (NAV_TITLE_IMAGE_WIDTH_AT_45 * 32) / 45
        : 280;
  const imageWidth = Math.min(preferredWidth, viewportWidth - gutter - 120);
  const leftPadding =
    ((STRAIGHT_VISIBLE_LEFT - STRAIGHT_CROP.x) / STRAIGHT_CROP.width) *
    imageWidth;
  return {
    centerX: gutter - leftPadding + imageWidth / 2,
    centerY: getHeaderHeight(viewportWidth) / 2,
    imageWidth,
  };
}

export default function Logo() {
  const pathname = usePathname();
  const hasSplash = pathname === "/";
  const [scrollRestored, setScrollRestored] = useState(false);

  useEffect(() => {
    let frame = 0;
    // Browser scroll restoration can happen after hydration and the load event.
    function revealAfterRestoration() {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setScrollRestored(true));
      });
    }
    if (document.readyState === "complete") revealAfterRestoration();
    else window.addEventListener("load", revealAfterRestoration, { once: true });
    return () => {
      window.removeEventListener("load", revealAfterRestoration);
      cancelAnimationFrame(frame);
    };
  }, []);

  const viewport = useViewport();
  const mounted = viewport.mounted;
  const nativeScrollAnimation =
    mounted &&
    viewport.width < 768 &&
    CSS.supports("animation-timeline: scroll()");

  const scrollRange = viewport.height * SPLASH_HEIGHT_RATIO;
  const scrollRatio = useCappedScrollRatio(
    scrollRange,
    viewport.width < 768 ? 1 : 1.08,
    !nativeScrollAnimation,
  );
  const progress = Math.min(scrollRatio, 1);

  function enterSite() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animationEnd = window.innerHeight * SPLASH_HEIGHT_RATIO * 1.59;
    const nextSection = document.getElementById("training-that-comes-to-you");
    const nextSectionTop = nextSection
      ? window.scrollY + nextSection.getBoundingClientRect().top
      : animationEnd;
    window.scrollTo({
      top: Math.max(0, nextSectionTop - getHeaderHeight(window.innerWidth)),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  const enterIndicator = (
    <button
      type="button"
      aria-label="Scroll to the main site"
      onClick={enterSite}
      className={`${nativeScrollAnimation ? "native-enter-indicator" : ""} fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-[62] flex -translate-x-1/2 cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-2 text-gold-400`}
      style={
        nativeScrollAnimation
          ? undefined
          : {
              opacity: Math.max(0, 1 - progress / 0.35),
              pointerEvents: progress < 0.35 ? "auto" : "none",
            }
      }
    >
      <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em]">
        Scroll
      </span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2">
        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );

  if (!hasSplash) {
    const end = mounted
      ? getEndMetrics(viewport.width)
      : { size: undefined, left: undefined, top: 4 };
    return (
      <Link
        href="/#top"
        className="header-logo fixed left-3 top-3 z-[60] w-[72px] drop-shadow-lg sm:left-4 sm:top-4 sm:w-[88px] md:left-5 md:top-5 md:w-36 lg:w-[168px]"
        style={
          mounted
            ? { top: end.top, left: end.left, width: end.size }
            : undefined
        }
      >
        <Image
          src="/truenorthk9logoflattenednotext.svg"
          alt={business.name}
          width={1024}
          height={1024}
          priority
          unoptimized
          className="h-auto w-full"
          style={{ filter: "brightness(1.24) contrast(0.96)" }}
        />
      </Link>
    );
  }

  if (!mounted || !scrollRestored) return null;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = reduceMotion ? 1 : easeSplashProgress(progress);
  const logoFilter = `brightness(${1 + ease * 0.24}) contrast(${1 - ease * 0.04})`;
  const end = getEndMetrics(viewport.width);
  const headerHeight = getHeaderHeight(viewport.width);
  const splashHeight = viewport.height * SPLASH_HEIGHT_RATIO;
  const availableHeight = splashHeight - headerHeight;
  const startSize = Math.min(viewport.width * 0.9, 980, availableHeight * 0.97);
  const startLeft = viewport.width / 2 - startSize / 2;
  const startTop = headerHeight + (availableHeight - startSize) / 2;

  const navTarget = getNavTitleTarget(viewport.width);
  const wordmarkScale =
    (navTarget.imageWidth * ARTBOARD_SIZE) / (STRAIGHT_CROP.width * startSize);
  const finalWordmarkLayerSize = startSize * wordmarkScale;
  const finalWordmarkLeft = navTarget.centerX - navTarget.imageWidth / 2;
  const finalWordmarkHeight =
    navTarget.imageWidth / (STRAIGHT_CROP.width / STRAIGHT_CROP.height);
  const finalWordmarkTop = navTarget.centerY - finalWordmarkHeight / 2;
  const wordmarkX =
    finalWordmarkLeft -
    startLeft -
    (STRAIGHT_CROP.x / ARTBOARD_SIZE) * finalWordmarkLayerSize;
  const wordmarkY =
    finalWordmarkTop -
    startTop -
    (STRAIGHT_CROP.y / ARTBOARD_SIZE) * finalWordmarkLayerSize;
  const heroFontSize = Math.min(
    Math.max(viewport.width * 0.06, 38.4),
    54,
  );
  const heroSvgScale = heroFontSize / 160;
  const finalTaglineLayerSize = ARTBOARD_SIZE * heroSvgScale;
  const heroGutter =
    viewport.width >= 1024
      ? viewport.width >= 1632 ? (document.documentElement.clientWidth - 1152) / 2 : 240
      : viewport.width >= 768
        ? 210
        : viewport.width >= 640
          ? 40
          : 24;
  const heroTop =
    viewport.width >= 768
      ? HERO_STICKY_TOP + HERO_DESKTOP_TOP_PADDING
      : headerHeight +
        viewport.height * SPLASH_HEIGHT_RATIO +
        (viewport.width >= 640 ? 40 : 32) -
        scrollRange;
  const finalTaglineLeft = heroGutter - 154.04 * heroSvgScale;
  const finalTaglineTop = heroTop - 725.76 * heroSvgScale;
  const taglineX = finalTaglineLeft - startLeft;
  const taglineY = finalTaglineTop - startTop;
  const taglineScale = finalTaglineLayerSize / startSize;
  const taglineOpacity = reduceMotion
    ? 0
    : Math.max(0, 1 - Math.max(0, scrollRatio - 1) / 0.08);

  if (nativeScrollAnimation && !reduceMotion) {
    const initialEase = easeSplashProgress(Math.min(Math.max(0, window.scrollY) / scrollRange, 1));
    const logoTravelStyle = {
      left: startLeft,
      top: startTop,
      width: startSize,
      "--travel-x": `${end.left - startLeft}px`,
      "--travel-y": `${end.top - startTop}px`,
      "--travel-scale": end.size / startSize,
      transform: `translate3d(${(end.left - startLeft) * initialEase}px, ${(end.top - startTop) * initialEase}px, 0) scale(${1 + (end.size / startSize - 1) * initialEase})`,
    } as CSSProperties;
    const taglineTravelStyle = {
      left: startLeft,
      top: startTop,
      width: startSize,
      height: startSize,
      "--travel-x": `${taglineX}px`,
      "--travel-y": `${taglineY}px`,
      "--travel-scale": taglineScale,
    } as CSSProperties;
    const wordmarkTravelStyle = {
      left: startLeft,
      top: startTop,
      width: startSize,
      height: startSize,
      "--travel-x": `${wordmarkX}px`,
      "--travel-y": `${wordmarkY}px`,
      "--travel-scale": wordmarkScale,
    } as CSSProperties;

    return (
      <>
        <button
          type="button"
          aria-label="Enter the True North K9 site"
          onClick={enterSite}
          className="native-logo-travel fixed z-[60] cursor-pointer border-0 bg-transparent p-0"
          style={logoTravelStyle}
        >
          <Image
            src="/truenorthk9logoflattenednotext.svg"
            alt={business.name}
            width={1024}
            height={1024}
            priority
            unoptimized
            className="native-logo-image h-auto w-full"
          />
        </button>
        <div
          aria-hidden="true"
          className="native-tagline-layer pointer-events-none fixed z-[60]"
          style={taglineTravelStyle}
        >
          <AnimatedTagline progress={0} nativeScroll />
        </div>
        <div
          aria-hidden="true"
          className="native-wordmark-layer pointer-events-none fixed z-[60]"
          style={wordmarkTravelStyle}
        >
          <AnimatedWordmark progress={0} nativeScroll />
        </div>
        {enterIndicator}
      </>
    );
  }

  if (viewport.width < 768) {
    const transitionTransform = `translate3d(${(end.left - startLeft) * ease}px, ${(end.top - startTop) * ease}px, 0) scale(${1 + (end.size / startSize - 1) * ease})`;
    const wordmarkRevealProgress = Math.max(
      0,
      Math.min(1, (progress - 0.76) / 0.24),
    );
    const wordmarkReveal =
      wordmarkRevealProgress *
      wordmarkRevealProgress *
      (3 - 2 * wordmarkRevealProgress);
    const splashOpacity = 1 - wordmarkReveal;

    return (
      <>
        <button
          type="button"
          aria-label="Enter the True North K9 site"
          onClick={enterSite}
          className="fixed z-[60] cursor-pointer border-0 bg-transparent p-0"
          style={{
            left: startLeft,
            top: startTop,
            width: startSize,
            transform: transitionTransform,
            transformOrigin: "0 0",
            willChange: progress < 1 ? "transform" : "auto",
            backfaceVisibility: "hidden",
          }}
        >
          <Image
            src="/truenorthk9logoflattenednotext.svg"
            alt={business.name}
            width={1024}
            height={1024}
            priority
            unoptimized
            className="h-auto w-full"
            style={{ filter: logoFilter }}
          />
        </button>
        {splashOpacity > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[61]"
            style={{
              left: startLeft,
              top: startTop,
              width: startSize,
              opacity: splashOpacity,
              transform: transitionTransform,
              transformOrigin: "0 0",
              willChange: "transform, opacity",
              backfaceVisibility: "hidden",
            }}
          >
            <Image
              src="/truenorthk9logoflattened.svg"
              alt=""
              width={1024}
              height={1024}
              priority
              unoptimized
              className="h-auto w-full"
            />
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[60]"
          style={{
            left: finalWordmarkLeft,
            top: finalWordmarkTop,
            width: navTarget.imageWidth,
            opacity: wordmarkReveal,
            transform: `translate3d(0, ${(1 - wordmarkReveal) * 8}px, 0)`,
            willChange: wordmarkReveal < 1 ? "transform, opacity" : "auto",
          }}
        >
          <Image
            src="/truenorthstraighttext-cropped.svg"
            alt=""
            width={1408}
            height={130}
            priority
            unoptimized
            className="h-auto w-full"
          />
        </div>
        {enterIndicator}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Enter the True North K9 site"
        onClick={enterSite}
        className="fixed z-[60] cursor-pointer border-0 bg-transparent p-0"
        style={{
          left: startLeft,
          top: startTop,
          width: startSize,
          transform: `translate3d(${(end.left - startLeft) * ease}px, ${(end.top - startTop) * ease}px, 0) scale(${1 + (end.size / startSize - 1) * ease})`,
          transformOrigin: "0 0",
          willChange: progress < 1 ? "transform" : "auto",
          backfaceVisibility: "hidden",
        }}
      >
        <Image
          src="/truenorthk9logoflattenednotext.svg"
          alt={business.name}
          width={1024}
          height={1024}
          priority
          unoptimized
          className="h-auto w-full"
          style={{ filter: logoFilter }}
        />
      </button>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[60]"
        style={{
          left: startLeft,
          top: startTop,
          width: startSize,
          height: startSize,
          transform: `translate3d(${taglineX * ease}px, ${taglineY * ease}px, 0) scale(${1 + (taglineScale - 1) * ease})`,
          transformOrigin: "0 0",
          opacity: taglineOpacity,
          willChange: scrollRatio < 1.08 ? "transform, opacity" : "auto",
          backfaceVisibility: "hidden",
        }}
      >
        <AnimatedTagline progress={ease} />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[60]"
        style={{
          left: startLeft,
          top: startTop,
          width: startSize,
          height: startSize,
          transform: `translate3d(${wordmarkX * ease}px, ${wordmarkY * ease}px, 0) scale(${1 + (wordmarkScale - 1) * ease})`,
          transformOrigin: "0 0",
          willChange: progress < 1 ? "transform" : "auto",
          backfaceVisibility: "hidden",
        }}
      >
        <AnimatedWordmark progress={ease} />
      </div>
      {enterIndicator}
    </>
  );
}

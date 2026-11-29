"use client";

import { useCallback, useSyncExternalStore } from "react";

let scrollY = 0;
let animationFrame = 0;
const listeners = new Set<() => void>();

function updateScrollPosition() {
  animationFrame = 0;
  const nextScrollY = Math.max(0, window.scrollY);
  if (nextScrollY === scrollY) return;
  scrollY = nextScrollY;
  listeners.forEach((listener) => listener());
}

function onScroll() {
  if (!animationFrame) {
    animationFrame = window.requestAnimationFrame(updateScrollPosition);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (listeners.size === 1) {
    scrollY = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("scroll", onScroll);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
  };
}

function getSnapshot() {
  return Math.max(0, window.scrollY);
}

function getServerSnapshot() {
  return 0;
}

function useScrollPosition() {
  const currentScrollY = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return currentScrollY;
}

export function useScrollProgress(range: number) {
  return Math.min(useScrollPosition() / range, 1);
}

export function useScrollRatio(range: number) {
  return useScrollPosition() / range;
}

export function useCappedScrollRatio(
  range: number,
  maxRatio: number,
  enabled = true,
) {
  const subscribeToRatio = useCallback(
    (listener: () => void) => (enabled ? subscribe(listener) : () => {}),
    [enabled],
  );
  const getRatioSnapshot = useCallback(
    () => (enabled ? Math.min(Math.max(0, window.scrollY) / range, maxRatio) : 0),
    [enabled, range, maxRatio],
  );
  const getServerRatioSnapshot = useCallback(() => 0, []);

  return useSyncExternalStore(
    subscribeToRatio,
    getRatioSnapshot,
    getServerRatioSnapshot,
  );
}

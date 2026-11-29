"use client";

import { useSyncExternalStore } from "react";

type Viewport = {
  width: number;
  height: number;
  mounted: boolean;
};

const serverViewport: Viewport = { width: 1280, height: 800, mounted: false };
let viewport = serverViewport;
const listeners = new Set<() => void>();

function updateViewport() {
  if (viewport.mounted && viewport.width === window.innerWidth) return;
  viewport = {
    width: window.innerWidth,
    height: window.innerHeight,
    mounted: true,
  };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (listeners.size === 1) {
    updateViewport();
    window.addEventListener("resize", updateViewport);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("resize", updateViewport);
    }
  };
}

function getSnapshot() {
  return viewport;
}

function getServerSnapshot() {
  return serverViewport;
}

export function useViewport() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

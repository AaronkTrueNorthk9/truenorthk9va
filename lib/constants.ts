// Shared with Hero's fade-in and Logo's splash-to-corner animation so both
// stay in sync against the same scroll distance.
export const SPLASH_HEIGHT_RATIO = 0.85;

// The desktop hero content is sticky. Keep its top position and internal top
// padding shared with the logo morph so the animated tagline lands exactly on
// the permanent SVG headline.
export const HERO_STICKY_TOP = 200;
export const HERO_DESKTOP_TOP_PADDING = 40;

export function easeSplashProgress(progress: number) {
  return 1 - Math.pow(1 - progress, 4);
}

/**
 * Shared design tokens for SwiftCare.
 *
 * One restrained medical/emergency system: a calm neutral surface ramp, a
 * single clear red reserved for emergency actions, and supporting semantic
 * colours. Everything is a plain `as const` object so it can be spread straight
 * into StyleSheet.create with no runtime dependencies.
 */

export const colors = {
  // Surfaces & lines
  background: "#F4F6FA",
  surface: "#FFFFFF",
  surfaceAlt: "#EDF1F8",
  surfaceSunken: "#E2E9F4",
  border: "#E8EDF5",
  borderSoft: "#EDF1F8",
  borderStrong: "#D3DCEA",

  // Neutral text ramp (dark → light)
  ink: "#17243A",
  inkSoft: "#26364E",
  neutral: "#5E6677",
  muted: "#8792A4",
  faint: "#A0A9B7",
  neutralLight: "#C9CED8",

  // Brand / emergency red
  primary: "#D92735",
  primaryDark: "#A71D2A",
  primarySoft: "#FDEBED",
  primaryTint: "#FFF0F0",
  brand: "#D92735",
  brandDark: "#A71D2A",
  emergency: "#D92735",

  // Semantic
  danger: "#C81E2B",
  dangerSoft: "#FDEBED",
  success: "#2D8A68",
  successSoft: "#E7F5EF",
  warning: "#8A5B0F",
  warningSoft: "#FFF4DD",
  info: "#2563A6",
  infoSoft: "#EAF2FB",
  link: "#2563A6",

  // Base
  overlay: "rgba(23, 36, 58, 0.45)",
  white: "#FFFFFF",
  black: "#0B1220",
} as const;

/**
 * Gradient fills.
 *
 * A flat red reads as a sticker; a slight lightening toward one corner reads
 * as a lit surface. These pairs give the primary actions, the brand mark and
 * the active navigation item one shared light source, which is what ties the
 * screens together as a single system rather than a pile of red buttons.
 */
export const gradient = {
  /** The primary action: brand red, lit from the top-left. */
  brand: ["#F0454F", "#D92735", "#A81B28"] as const,
  /** A deeper cut of the same light, for dark and pressed surfaces. */
  brandDeep: ["#C0202D", "#8E1420"] as const,
  /** The softest tint, for quiet accents that still belong to the brand. */
  brandTint: ["#FFF3F3", "#FDE7E9"] as const,
} as const;

/** A single spacing scale (4pt grid) so padding and gaps stay consistent. */
export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
} as const;

export const radius = {
  xs: 10,
  sm: 12,
  md: 16,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

/** Type scale: sizes, line heights, weights and tracking. */
export const typography = {
  size: {
    xs: 10.5,
    sm: 12,
    md: 13.5,
    lg: 16,
    xl: 20,
    xxl: 25,
    hero: 34,
  },
  lineHeight: {
    xs: 15,
    sm: 17,
    md: 19,
    lg: 22,
    xl: 26,
    xxl: 31,
  },
  weight: {
    regular: "400",
    medium: "600",
    semibold: "700",
    bold: "800",
    black: "900",
  },
  letterSpacing: {
    tight: -0.4,
    normal: 0,
    wide: 0.3,
    wider: 1.2,
  },
} as const;

/** Elevation levels. `raised` is the original brand-tinted hero shadow. */
export const shadow = {
  card: {
    shadowColor: "#17243A",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: "#A71D2A",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  sheet: {
    shadowColor: "#17243A",
    shadowOpacity: 0.16,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: -6 },
    elevation: 12,
  },
} as const;

/** The elevation set under a friendlier name. */
export const elevation = shadow;

/**
 * Glassmorphism surfaces.
 *
 * A glass panel is a translucent white film over a blur of whatever sits
 * behind it, finished with a hairline rim that catches the light. The film is
 * translucent rather than opaque on purpose: the colours behind it must show
 * through for the effect to read.
 */
export const glass = {
  /** The film laid over the blur, 0–1 white. */
  sheen: 0.42,
  /** A stronger film for panels that carry text and need more contrast. */
  sheenStrong: 0.62,
  /** Base translucency of the panel before the blur. */
  tint: "rgba(255,255,255,0.32)",
  /** A frosted panel that carries text — translucent, but readable without a blur. */
  panel: "rgba(255,255,255,0.62)",
  /** Hairline rim along the top edge of the glass. */
  border: "rgba(255,255,255,0.7)",
  /** The rim along the bottom edge, which sits in shadow. */
  borderSoft: "rgba(23,36,58,0.06)",
} as const;

/** A gradient needs at least two stops, so the type carries that guarantee. */
type Gradient = [string, string, ...string[]];

/** Gradient stop positions, likewise guaranteed to have at least two entries. */
type Stops = [number, number, ...number[]];

/**
 * Liquid glass — the iOS-style "water" material.
 *
 * Where `glass` describes the film, `liquid` describes the light: a blurred
 * pane lit from above by a soft gradient, finished with a specular highlight
 * along its top edge and a bright rim. The same material tints any surface,
 * which is how the emergency hero can stay unmistakably red while still
 * reading as glass.
 */
export const liquid = {
  /** Backdrop blur strength for the three pane sizes, 0–100. */
  blur: { pane: 28, tile: 22, chip: 18, hero: 16 },
  /** Neutral pane: lit at the top, clear through the middle, glowing at the foot. */
  paneSheen: ["rgba(255,255,255,0.5)", "rgba(255,255,255,0.14)", "rgba(255,255,255,0.3)"] as Gradient,
  paneStops: [0, 0.55, 1] as Stops,
  /** Brand pane: a solid, proper red lit from the top, so white text stays crisp. */
  brandSheen: ["#EE3C46", "#D8232F", "#A8141F"] as Gradient,
  brandStops: [0, 0.5, 1] as Stops,
  /** The specular highlight that runs down from the top inside edge. */
  highlight: ["rgba(255,255,255,0.85)", "rgba(255,255,255,0)"] as Gradient,
  highlightStops: [0, 1] as Stops,
  /** How far down the pane the highlight reaches. */
  highlightHeight: "58%",
  /**
   * The brand pane keeps only a faint sheen: a strong white highlight over red
   * reads as washed-out pink, so the red stays red and the text carries the
   * contrast instead.
   */
  brandHighlight: ["rgba(255,255,255,0.26)", "rgba(255,255,255,0)"] as Gradient,
  brandHighlightHeight: "38%",
  /** The hairline rim that catches the light around the pane. */
  rim: "rgba(255,255,255,0.72)",
};

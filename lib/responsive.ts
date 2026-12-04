import { useWindowDimensions } from "react-native";
import { spacing } from "../theme";

/**
 * One place that decides how the UI adapts to the screen it is drawn on.
 *
 * Three device classes are recognised and each gets its own arrangement:
 *   - phone   — a single, comfortable column with phone-sized gutters;
 *   - tablet  — a wider centred column that splits card lists into two;
 *   - desktop — a side rail, three card columns and generous gutters.
 *
 * Everything is derived from the live window width, so rotating the device or
 * resizing the browser re-lays the app out immediately.
 */

export const BREAKPOINT = {
  /** Below this the layout is treated as a phone. */
  medium: 700,
  /** At or above this the side rail replaces the bottom tab bar. */
  wide: 1000,
  /** At or above this card lists can show three columns. */
  desktop: 1280,
} as const;

/** The device class a viewport belongs to. */
export type Device = "phone" | "tablet" | "desktop";

export type Layout = {
  width: number;
  height: number;
  /** Phone, tablet or desktop. */
  device: Device;
  /** Phone-sized viewport. */
  isCompact: boolean;
  /** Tablet / desktop viewport. */
  isMedium: boolean;
  /** Desktop-width viewport that shows the side rail. */
  isWide: boolean;
  /** Large desktop viewport that can hold three columns. */
  isDesktop: boolean;
  /** How many card columns the content area can hold. */
  columns: number;
  /** Horizontal page gutter. */
  gutter: number;
  /** Widest the readable content column is allowed to get. */
  contentMaxWidth: number;
};

/** Pure mapping from a viewport size to the layout it should use. */
export function layoutFor(width: number, height = 0): Layout {
  const isMedium = width >= BREAKPOINT.medium;
  const isWide = width >= BREAKPOINT.wide;
  const isDesktop = width >= BREAKPOINT.desktop;
  const device: Device = isDesktop ? "desktop" : isMedium ? "tablet" : "phone";

  return {
    width,
    height,
    device,
    isCompact: !isMedium,
    isMedium,
    isWide,
    isDesktop,
    columns: isDesktop ? 3 : isMedium ? 2 : 1,
    gutter: isDesktop ? spacing.xxxl : isMedium ? spacing.xxl : spacing.xl,
    contentMaxWidth: isDesktop ? 1360 : isMedium ? 960 : 720,
  };
}

/** Live layout for the current window. */
export function useResponsive(): Layout {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}

/**
 * Centred, width-limited content container. Spread it after a screen's base
 * page style so the gutter and max width win over the defaults.
 */
export function pageContainer(layout: Layout) {
  return {
    width: "100%" as const,
    maxWidth: layout.contentMaxWidth,
    alignSelf: "center" as const,
    paddingHorizontal: layout.gutter,
  };
}

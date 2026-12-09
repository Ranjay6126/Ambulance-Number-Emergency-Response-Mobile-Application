import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { glass, radius } from "../theme";
import { LiquidGlass } from "./LiquidGlass";

type GlassProps = {
  children?: React.ReactNode;
  /** Margins, padding and sizing for the surface. */
  style?: StyleProp<ViewStyle>;
  /** Corner radius of the panel. */
  corner?: number;
  /** Backdrop blur strength, 0–100. */
  intensity?: number;
  /** Opacity of the white film laid over the blur, 0–1. */
  sheen?: number;
  /**
   * Real backdrop blur. Lists with hundreds of rows turn this off and keep the
   * translucent film, which looks frosted at a fraction of the cost.
   */
  blur?: boolean;
  /** Drop shadow under the panel. */
  elevated?: boolean;
};

/**
 * A frosted panel: the LiquidGlass material with a translucent white film on
 * top, which is what keeps text legible on glass. The `sheen` value dials that
 * film from faint (over colour) to strong (over content).
 */
export function Glass({
  children,
  style,
  corner = radius.lg,
  intensity = 45,
  sheen = glass.sheen,
  blur = true,
  elevated = true,
}: GlassProps) {
  return (
    <LiquidGlass corner={corner} intensity={intensity} blur={blur} elevated={elevated} style={style}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: corner, backgroundColor: `rgba(255,255,255,${sheen})` }]}
      />
      {children}
    </LiquidGlass>
  );
}

/**
 * The water behind the glass.
 *
 * Soft, off-screen glows in the brand and supporting colours. Without them a
 * translucent panel would sit over flat grey and the blur would have nothing to
 * show — this is what makes the glass read as glass, and what gives every pane
 * its slow, swimming colour as the page scrolls past.
 */
export function AmbientBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.blob, styles.blobBrand]} />
      <View style={[styles.blob, styles.blobInfo]} />
      <View style={[styles.blob, styles.blobViolet]} />
      <View style={[styles.blob, styles.blobSuccess]} />
      <View style={[styles.blob, styles.blobAqua]} />
      <View style={[styles.blob, styles.blobWarm]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "transparent",
  },
  blobBrand: {
    top: 20,
    right: -30,
    shadowColor: "#D92735",
    shadowOpacity: 0.52,
    shadowRadius: 165,
    shadowOffset: { width: 0, height: 0 },
  },
  blobInfo: {
    top: 300,
    left: -50,
    shadowColor: "#2563A6",
    shadowOpacity: 0.46,
    shadowRadius: 185,
    shadowOffset: { width: 0, height: 0 },
  },
  blobViolet: {
    top: "30%",
    right: -40,
    shadowColor: "#7C5CFA",
    shadowOpacity: 0.3,
    shadowRadius: 200,
    shadowOffset: { width: 0, height: 0 },
  },
  blobSuccess: {
    bottom: 60,
    right: 10,
    shadowColor: "#2D8A68",
    shadowOpacity: 0.38,
    shadowRadius: 170,
    shadowOffset: { width: 0, height: 0 },
  },
  blobAqua: {
    top: "52%",
    right: -60,
    shadowColor: "#1FA9B8",
    shadowOpacity: 0.34,
    shadowRadius: 190,
    shadowOffset: { width: 0, height: 0 },
  },
  blobWarm: {
    bottom: -40,
    left: -30,
    shadowColor: "#E9A23B",
    shadowOpacity: 0.3,
    shadowRadius: 175,
    shadowOffset: { width: 0, height: 0 },
  },
});

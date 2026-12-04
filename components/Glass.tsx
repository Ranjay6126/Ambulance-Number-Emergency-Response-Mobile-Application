import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { glass, radius, shadow } from "../theme";

type GlassProps = {
  children?: React.ReactNode;
  /** Margins, padding and sizing for the outer surface. */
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
 * A glassmorphism panel: a translucent white film over a blur of whatever sits
 * behind it, with a hairline rim. The blur is clipped to the panel's corners by
 * an inner view, so the shadow on the outer view is never cut off.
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
    <View
      style={[
        elevated ? shadow.card : null,
        { borderRadius: corner, backgroundColor: glass.tint },
        style,
      ]}
    >
      <View style={[styles.clip, { borderRadius: corner }]}>
        {blur ? <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFill} /> : null}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: corner,
              backgroundColor: `rgba(255,255,255,${sheen})`,
              borderWidth: 1,
              borderColor: glass.border,
            },
          ]}
        />
        {children}
      </View>
    </View>
  );
}

/**
 * The colour behind the glass.
 *
 * Three soft, off-screen glows in the brand colours. Without them a translucent
 * panel would sit over flat grey and the blur would have nothing to show — this
 * is what makes the glass read as glass.
 */
export function AmbientBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.blob, styles.blobBrand]} />
      <View style={[styles.blob, styles.blobInfo]} />
      <View style={[styles.blob, styles.blobSuccess]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },

  blob: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "transparent",
  },
  blobBrand: {
    top: 40,
    right: -20,
    shadowColor: "#D92735",
    shadowOpacity: 0.5,
    shadowRadius: 150,
    shadowOffset: { width: 0, height: 0 },
  },
  blobInfo: {
    top: 320,
    left: -40,
    shadowColor: "#2563A6",
    shadowOpacity: 0.42,
    shadowRadius: 170,
    shadowOffset: { width: 0, height: 0 },
  },
  blobSuccess: {
    bottom: 80,
    right: 20,
    shadowColor: "#2D8A68",
    shadowOpacity: 0.36,
    shadowRadius: 160,
    shadowOffset: { width: 0, height: 0 },
  },
});

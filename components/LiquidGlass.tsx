import React from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { liquid, radius, shadow } from "../theme";

/** Which light the pane carries: plain daylight, or the brand's red. */
export type GlassTone = "neutral" | "brand";

type Props = {
  children?: React.ReactNode;
  /** Margins and sizing for the pane. */
  style?: StyleProp<ViewStyle>;
  /** Padding and alignment for the content that sits on the glass. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Corner radius of the pane. */
  corner?: number;
  /** Backdrop blur strength, 0–100. */
  intensity?: number;
  /** Daylight glass, or glass over the brand red. */
  tone?: GlassTone;
  /**
   * Real backdrop blur. Long lists turn this off and keep the gradient, which
   * still reads as glass at a fraction of the cost.
   */
  blur?: boolean;
  /** Drop shadow under the pane. */
  elevated?: boolean;
  /** The specular highlight along the top inside edge. */
  highlight?: boolean;
};

/**
 * Liquid glass — the iOS-style "water" surface.
 *
 * A blurred pane lit from above by a soft gradient, with a specular highlight
 * running down from the top edge and a bright hairline rim. The material fills
 * the whole pane (padding on `style` does not cut into it); the content is laid
 * out on top through `contentStyle`.
 */
export function LiquidGlass({
  children,
  style,
  contentStyle,
  corner = radius.lg,
  intensity = liquid.blur.pane,
  tone = "neutral",
  blur = true,
  elevated = true,
  highlight = true,
}: Props) {
  const isBrand = tone === "brand";
  const sheen = isBrand ? liquid.brandSheen : liquid.paneSheen;
  const stops = isBrand ? liquid.brandStops : liquid.paneStops;
  const highlightColors = isBrand ? liquid.brandHighlight : liquid.highlight;
  const highlightHeight = isBrand ? liquid.brandHighlightHeight : liquid.highlightHeight;

  return (
    <View style={[elevated ? shadow.card : null, { borderRadius: corner }, style]}>
      <View style={[StyleSheet.absoluteFill, styles.material, { borderRadius: corner }]}>
        {blur ? <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFill} /> : null}
        <LinearGradient
          colors={sheen}
          locations={stops}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {highlight ? (
          <LinearGradient
            colors={highlightColors}
            locations={liquid.highlightStops}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.highlight, { height: highlightHeight as DimensionValue }]}
          />
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: corner }]} />
      </View>

      {contentStyle ? <View style={contentStyle}>{children}</View> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  material: { overflow: "hidden" },
  highlight: { position: "absolute", top: 0, left: 0, right: 0 },
  rim: { borderWidth: 1, borderColor: liquid.rim },
});

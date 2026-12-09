import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradient, liquid, radius, shadow, spacing, typography } from "./theme";
import { Icon } from "./components/ui";
import { AmbientBackground, Glass } from "./components/Glass";
import { TABS, type Tab } from "./lib/tabs";
import { SavedProvider, useSaved } from "./lib/favorites";
import { RecentsProvider } from "./lib/recents";
import { useResponsive } from "./lib/responsive";
import { callPhone } from "./lib/links";
import { nationalAmbulanceNumber } from "./ambulanceDirectory";
import { HomeScreen } from "./screens/HomeScreen";
import { DirectoryScreen } from "./screens/DirectoryScreen";
import { RoutesScreen } from "./screens/RoutesScreen";
import { ProfileScreen } from "./screens/ProfileScreen";

export default function App() {
  const [tab, setTab] = useState<Tab>("Home");
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const autoAsked = useRef(false);
  const inFlight = useRef(false);

  const findMyLocation = useCallback(async (options: { silent?: boolean } = {}) => {
    const { silent = false } = options;
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    setIsLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationDenied(true);
        if (!silent) {
          Alert.alert(
            "Location permission needed",
            "Allow location access so SwiftCare can show the ambulance numbers published for your area.",
          );
        }
        return;
      }
      setLocationDenied(false);
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation(position.coords);
    } catch (error) {
      setLocationDenied(true);
      if (!silent) {
        Alert.alert(
          "Unable to get location",
          error instanceof Error ? error.message : "Check that location services are enabled, then try again.",
        );
      }
    } finally {
      inFlight.current = false;
      setIsLocating(false);
    }
  }, []);

  // Ask for location the moment the app opens, so the ambulance numbers for the
  // user's own area are already on screen without any tapping.
  useEffect(() => {
    if (autoAsked.current) {
      return;
    }
    autoAsked.current = true;
    void findMyLocation({ silent: true });
  }, [findMyLocation]);

  const goTo = (next: Tab) => setTab(next);

  return (
    <SafeAreaProvider>
      <SavedProvider>
        <RecentsProvider>
          <Shell
            tab={tab}
            location={location}
            isLocating={isLocating}
            locationDenied={locationDenied}
            findMyLocation={findMyLocation}
            goTo={goTo}
          />
        </RecentsProvider>
      </SavedProvider>
    </SafeAreaProvider>
  );
}

function Shell({
  tab,
  location,
  isLocating,
  locationDenied,
  findMyLocation,
  goTo,
}: {
  tab: Tab;
  location: Location.LocationObjectCoords | null;
  isLocating: boolean;
  locationDenied: boolean;
  findMyLocation: () => void;
  goTo: (tab: Tab) => void;
}) {
  const insets = useSafeAreaInsets();
  const layout = useResponsive();
  const wide = layout.isWide;
  const savedCount = useSaved().count;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />

      {/* Soft colour behind everything, so the glass panels have something to blur. */}
      <AmbientBackground />

      <View style={styles.shell}>
        {wide ? (
          <View style={styles.rail} accessibilityRole="tablist" accessibilityLabel="Main navigation">
            {TABS.map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={[styles.railItem, active && styles.railItemActive]}
                  onPress={() => goTo(item.key)}
                  accessibilityRole="tab"
                  accessibilityLabel={`${item.label} tab`}
                  accessibilityState={{ selected: active }}
                >
                  {active ? (
                    <LinearGradient
                      colors={gradient.brand}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
                      pointerEvents="none"
                    />
                  ) : null}
                  <Icon name={item.icon} size={20} color={active ? colors.white : colors.faint} />
                  <Text style={[styles.railLabel, active && styles.railLabelActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.body}>
          <Glass corner={0} intensity={liquid.blur.tile} elevated={false} style={styles.headerGlass}>
            <View style={[styles.header, { paddingHorizontal: layout.gutter }]}>
              <View style={styles.brand}>
                <View style={styles.brandMark}>
                  <LinearGradient
                    colors={gradient.brand}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
                    pointerEvents="none"
                  />
                  <Icon name="ambulance" size={20} color={colors.white} />
                </View>
                <View style={styles.brandText}>
                  <Text style={styles.brandName}>SwiftCare</Text>
                  <Text style={styles.brandDesc} numberOfLines={1}>
                    Nepal ambulance & emergency numbers
                  </Text>
                </View>
              </View>
              <Pressable
                style={styles.emergencyPill}
                onPress={() => callPhone(nationalAmbulanceNumber)}
                accessibilityRole="button"
                accessibilityLabel={`Call the national ambulance number ${nationalAmbulanceNumber}`}
              >
                <LinearGradient
                  colors={gradient.brand}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
                  pointerEvents="none"
                />
                <Icon name="phone" size={13} color={colors.white} />
                <Text style={styles.emergencyPillText}>{nationalAmbulanceNumber}</Text>
              </Pressable>
            </View>
          </Glass>

          <View style={styles.screen}>
            {tab === "Home" && (
              <HomeScreen
                location={location}
                isLocating={isLocating}
                locationDenied={locationDenied}
                onFindLocation={findMyLocation}
                onNavigate={goTo}
              />
            )}
            {tab === "Directory" && <DirectoryScreen location={location} />}
            {tab === "Routes" && (
              <RoutesScreen location={location} isLocating={isLocating} onFindLocation={findMyLocation} />
            )}
            {tab === "Profile" && <ProfileScreen />}
          </View>
        </View>
      </View>

      {!wide ? (
        <Glass
          corner={radius.xl}
          intensity={liquid.blur.pane}
          style={[styles.tabBarGlass, { marginBottom: Math.max(insets.bottom, spacing.sm) }]}
        >
          <View style={styles.tabBar}>
            {TABS.map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={styles.tabItem}
                  onPress={() => goTo(item.key)}
                  accessibilityRole="tab"
                  accessibilityLabel={`${item.label} tab`}
                  accessibilityState={{ selected: active }}
                >
                  <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                    {active ? (
                      <LinearGradient
                        colors={gradient.brand}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
                        pointerEvents="none"
                      />
                    ) : null}
                    <Icon name={item.icon} size={20} color={active ? colors.white : colors.faint} />
                    {item.key === "Directory" && savedCount > 0 ? (
                      <View style={styles.tabBadge}>
                        <Text style={styles.tabBadgeText}>{savedCount > 99 ? "99+" : savedCount}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Glass>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  headerGlass: { zIndex: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg - 2,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  brandText: { flex: 1 },
  brandName: { color: colors.ink, fontSize: typography.size.xl, fontWeight: typography.weight.black, letterSpacing: typography.letterSpacing.tight },
  brandDesc: { color: colors.muted, fontSize: typography.size.sm, marginTop: 2 },
  emergencyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: 44,
    paddingHorizontal: spacing.lg - 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    overflow: "hidden",
    ...shadow.raised,
  },
  emergencyPillText: { color: colors.white, fontSize: typography.size.md, fontWeight: typography.weight.black, letterSpacing: 0.5 },

  shell: { flex: 1, flexDirection: "row" },
  body: { flex: 1 },
  screen: { flex: 1 },

  rail: {
    width: 232,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.xs + 2,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  railItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 54,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    overflow: "hidden",
  },
  railItemActive: { backgroundColor: colors.primary, ...shadow.raised },
  railLabel: { color: colors.muted, fontSize: typography.size.md, fontWeight: typography.weight.semibold },
  railLabelActive: { color: colors.white, fontWeight: typography.weight.bold },

  tabBarGlass: {
    marginHorizontal: spacing.sm,
    marginTop: spacing.xs,
    ...shadow.sheet,
  },
  tabBar: {
    flexDirection: "row",
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  tabItem: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", gap: spacing.xxs },
  tabIconWrap: {
    width: 52,
    height: 30,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIconWrapActive: { backgroundColor: colors.primary },
  tabBadge: {
    position: "absolute",
    top: -4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.warning,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  tabBadgeText: { color: colors.white, fontSize: 10, fontWeight: typography.weight.bold },
  tabLabel: { color: colors.faint, fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  tabLabelActive: { color: colors.primary, fontWeight: typography.weight.bold },
});

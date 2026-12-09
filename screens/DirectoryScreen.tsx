import React, { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { LocationObjectCoords } from "expo-location";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradient, liquid, radius, spacing, typography } from "../theme";
import { AmbulanceCard } from "../components/AmbulanceCard";
import { Glass } from "../components/Glass";
import { Chip, EmptyState, Icon, NoticeCard, Pill, ScreenTitle, SearchField, Segmented } from "../components/ui";
import type { IconName, Tone } from "../components/ui";
import { callPhone, cleanText, coordsToOrigin, openMapsDirections, openUrl } from "../lib/links";
import { pageContainer, useResponsive } from "../lib/responsive";
import { searchDirectory } from "../lib/search";
import { useDebouncedValue } from "../lib/useDebounce";
import { apiEnabled } from "../lib/api";
import { useLiveDirectory, type LiveStatus } from "../lib/useLiveDirectory";
import { useSaved } from "../lib/favorites";
import {
  ambulanceDirectory,
  countByProvince,
  emergencyNumbers,
  listingLocation,
  nationalAmbulanceNumber,
  provincePoliceOffices,
  provinces,
  type AmbulanceListing,
  type Province,
} from "../ambulanceDirectory";

type Segment = "Providers" | "Helplines";

type Props = {
  location: LocationObjectCoords | null;
};

const SEGMENTS: { key: Segment; label: string; icon: "list" | "phone" }[] = [
  { key: "Providers", label: "Providers", icon: "list" },
  { key: "Helplines", label: "Helplines", icon: "phone" },
];

/**
 * The badge beside the result count. It tells the user where the numbers came
 * from, so they never have to wonder whether the list is fresh or the bundled
 * offline copy.
 */
const LIVE_STATUS: Record<LiveStatus, { label: string; tone: Tone; icon: IconName }> = {
  connecting: { label: "Connecting", tone: "info", icon: "refresh" },
  live: { label: "Live directory", tone: "success", icon: "globe" },
  offline: { label: "Offline copy", tone: "neutral", icon: "lock" },
};

export function DirectoryScreen({ location }: Props) {
  const layout = useResponsive();
  const saved = useSaved();
  const [segment, setSegment] = useState<Segment>("Providers");
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState<"All" | Province>("All");
  const [savedOnly, setSavedOnly] = useState(false);

  const origin = coordsToOrigin(location);
  const debouncedQuery = useDebouncedValue(query, 180);
  const live = useLiveDirectory(debouncedQuery, province);

  const results = useMemo(() => {
    if (savedOnly) {
      const savedMatches = searchDirectory(debouncedQuery, { province: "All" });
      return savedMatches.filter((item) => saved.ids.includes(item.id));
    }
    // When the service answered, its ranked, province-filtered list wins.
    if (live.items) {
      return live.items;
    }
    return searchDirectory(debouncedQuery, { province });
  }, [debouncedQuery, province, savedOnly, saved.ids, live.items]);

  const routeTo = useCallback(
    (item: AmbulanceListing) => openMapsDirections({ destination: listingLocation(item), origin }),
    [origin],
  );
  const openSource = useCallback((url: string) => openUrl(url, "Unable to open the source page"), []);

  const hasColumns = layout.columns > 1;

  const renderCard = (item: AmbulanceListing) => (
    <AmbulanceCard
      item={item}
      onCall={callPhone}
      onDirections={routeTo}
      onOpenSource={openSource}
    />
  );

  const heading = (
    <>
      <ScreenTitle
        eyebrow="Nepal directory"
        title="Ambulance & emergency numbers"
        subtitle="Numbers published by hospitals, municipalities and the Nepal Red Cross Society. Confirm availability and service area when you call."
      />
      <Segmented
        options={SEGMENTS}
        value={segment}
        onChange={setSegment}
        accessibilityLabel="Choose providers or helplines"
      />
    </>
  );

  if (segment === "Helplines") {
    return (
      <ScrollView contentContainerStyle={[styles.page, pageContainer(layout)]} showsVerticalScrollIndicator={false}>
        {heading}

        <Text style={styles.groupTitle}>National emergency short codes</Text>
        {emergencyNumbers.map((entry) => (
          <Glass key={entry.id} corner={radius.lg} intensity={liquid.blur.tile} style={styles.helplineWrap}>
            <View style={styles.helpline}>
              <Pressable
                style={styles.helplineNumber}
                onPress={() => callPhone(entry.number)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${entry.label} on ${entry.number}`}
              >
                <LinearGradient
                  colors={gradient.brandTint}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: radius.sm }]}
                  pointerEvents="none"
                />
                <Text style={styles.helplineNumberText}>{entry.number}</Text>
              </Pressable>
              <View style={styles.helplineBody}>
                <Text style={styles.helplineLabel}>{entry.label}</Text>
                <Text style={styles.helplineDescription}>{entry.description}</Text>
                <Pressable
                  onPress={() => openUrl(entry.source.url, "Unable to open the source")}
                  accessibilityRole="link"
                  accessibilityLabel={`Open source: ${entry.source.name}`}
                >
                  <Text style={styles.source} numberOfLines={1}>
                    Source: {entry.source.name}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Glass>
        ))}

        <Text style={[styles.groupTitle, styles.groupTitleSpaced]}>Province police control rooms</Text>
        <Text style={styles.groupHint}>
          Each province office coordinates the district offices below it. Police control on 100 reaches all of them.
        </Text>
        {provincePoliceOffices.map((office) => (
          <Glass key={office.province} corner={radius.lg} intensity={liquid.blur.tile} style={styles.policeWrap}>
            <View style={styles.policeCard}>
              <View style={styles.policeHead}>
                <View style={styles.policeBody}>
                  <Text style={styles.policeProvince}>{office.province}</Text>
                  <Text style={styles.policeCity}>{office.city}</Text>
                </View>
                <Pressable
                  style={styles.policeCall}
                  onPress={() => callPhone(office.phones[0])}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${office.province} province police on ${office.phones[0]}`}
                >
                  <Icon name="phone" size={14} color={colors.white} />
                  <Text style={styles.policeCallText}>{office.phones[0]}</Text>
                </Pressable>
              </View>
              <Text style={styles.policeDistricts}>{office.districts}</Text>
              {office.phones.length > 1 ? (
                <View style={styles.policeAlt}>
                  {office.phones.slice(1).map((phone) => (
                    <Chip key={phone} label={phone} onPress={() => callPhone(phone)} />
                  ))}
                </View>
              ) : null}
            </View>
          </Glass>
        ))}

        <NoticeCard tone="info">
          {`Short codes such as ${nationalAmbulanceNumber} work only inside Nepal. From abroad, dial the full number with the +977 country code.`}
        </NoticeCard>
      </ScrollView>
    );
  }

  return (
    <FlatList
      key={hasColumns ? `grid-${layout.columns}` : "list"}
      data={results}
      keyExtractor={(item) => item.id}
      numColumns={layout.columns}
      columnWrapperStyle={hasColumns ? styles.column : undefined}
      contentContainerStyle={[styles.page, pageContainer(layout)]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews
      renderItem={({ item }) => (hasColumns ? <View style={styles.cell}>{renderCard(item)}</View> : renderCard(item))}
      ListHeaderComponent={
        <>
          {heading}
          <View style={styles.searchWrap}>
            <SearchField
              value={query}
              onChangeText={(text) => setQuery(cleanText(text))}
              placeholder="Search district, city, hospital or number"
              accessibilityLabel="Search ambulance providers"
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip
              label={`★ Saved ${saved.count}`}
              active={savedOnly}
              onPress={() => setSavedOnly((value) => !value)}
              accessibilityLabel={savedOnly ? "Show all providers" : "Show only saved numbers"}
            />
            {savedOnly ? null : (
              <>
                <Chip
                  label={`All ${ambulanceDirectory.length}`}
                  active={province === "All"}
                  onPress={() => setProvince("All")}
                />
                {provinces.map((name) => (
                  <Chip
                    key={name}
                    label={`${name} ${countByProvince(name)}`}
                    active={province === name}
                    onPress={() => setProvince(name)}
                  />
                ))}
              </>
            )}
          </ScrollView>

          <View style={styles.resultRow}>
            <Text style={styles.resultCount}>
              {results.length} {savedOnly ? "saved" : ""} {results.length === 1 ? "contact" : "contacts"}
              {savedOnly ? "" : province === "All" ? "" : ` in ${province}`}
            </Text>
            {apiEnabled ? (
              <Pill
                label={LIVE_STATUS[live.status].label}
                tone={LIVE_STATUS[live.status].tone}
                icon={LIVE_STATUS[live.status].icon}
              />
            ) : null}
          </View>
        </>
      }
      ListEmptyComponent={
        <EmptyState
          icon={savedOnly ? "star" : "search"}
          title={savedOnly ? "Nothing saved yet" : "No match"}
          message={
            savedOnly
              ? "Tap the star on any provider and it will be kept here, even offline."
              : `No published contact matches “${query}”. Try another district or call the national number ${nationalAmbulanceNumber}.`
          }
        />
      }
      ListFooterComponent={
        <NoticeCard tone="info" title="How coverage works">
          {`Every district has a Nepal Red Cross Society chapter line (tagged "District chapter"), which covers the villages and rural municipalities inside it. Cities and nagarpalika lines are tagged "Municipality" or "Metropolitan city". Where a ward or village publishes no number of its own, call its district chapter or the national number ${nationalAmbulanceNumber}.`}
        </NoticeCard>
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: spacing.xs, paddingBottom: spacing.xxl },

  searchWrap: { marginTop: spacing.lg },

  chips: { gap: spacing.sm, paddingVertical: spacing.sm + 2, paddingBottom: spacing.md },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  resultCount: { color: colors.neutral, fontSize: typography.size.sm, fontWeight: typography.weight.bold, flexShrink: 1 },

  column: { gap: spacing.md },
  cell: { flex: 1 },

  groupTitle: { color: colors.ink, fontSize: typography.size.lg, fontWeight: typography.weight.bold, marginTop: spacing.lg, marginBottom: spacing.md },
  groupTitleSpaced: { marginTop: spacing.md },
  groupHint: { color: colors.muted, fontSize: typography.size.sm, lineHeight: typography.lineHeight.sm, marginBottom: spacing.md, marginTop: -spacing.xs },

  helplineWrap: { marginBottom: spacing.sm + 2 },
  helpline: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
  },
  helplineNumber: {
    minWidth: 64,
    minHeight: 54,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm + 2,
    overflow: "hidden",
  },
  helplineNumberText: { color: colors.primary, fontSize: typography.size.xl, fontWeight: typography.weight.black },
  helplineBody: { flex: 1 },
  helplineLabel: { color: colors.ink, fontSize: typography.size.md, fontWeight: typography.weight.bold },
  helplineDescription: { color: colors.muted, fontSize: typography.size.sm, lineHeight: typography.lineHeight.sm, marginTop: 3 },
  source: { color: colors.link, fontSize: typography.size.xs, fontWeight: typography.weight.semibold, marginTop: spacing.md - 2 },

  policeWrap: { marginBottom: spacing.sm + 2 },
  policeCard: {
    padding: spacing.lg - 2,
  },
  policeHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  policeBody: { flex: 1 },
  policeProvince: { color: colors.ink, fontSize: typography.size.md, fontWeight: typography.weight.bold },
  policeCity: { color: colors.muted, fontSize: typography.size.sm, marginTop: 3 },
  policeCall: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm - 2,
    backgroundColor: colors.inkSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  policeCallText: { color: colors.white, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  policeDistricts: { color: colors.muted, fontSize: typography.size.xs + 0.5, lineHeight: typography.lineHeight.xs, marginTop: spacing.sm + 2 },
  policeAlt: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm + 2, flexWrap: "wrap" },
});

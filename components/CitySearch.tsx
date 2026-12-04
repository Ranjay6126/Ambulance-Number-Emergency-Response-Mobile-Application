import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, glass, radius, spacing, typography } from "../theme";
import { Chip, Icon, IconTile, SearchField } from "./ui";
import { Glass } from "./Glass";
import { PressScale } from "./PressScale";
import { searchDirectory } from "../lib/search";
import { useResponsive } from "../lib/responsive";
import { useDebouncedValue } from "../lib/useDebounce";
import { useLiveDirectory } from "../lib/useLiveDirectory";
import { useRecents } from "../lib/recents";
import { callPhone, cleanText } from "../lib/links";
import { listingLocation, nationalAmbulanceNumber, type AmbulanceListing } from "../ambulanceDirectory";

type Props = {
  onDirections: (item: AmbulanceListing) => void;
  onOpenSource: (url: string) => void;
  onBrowseAll: () => void;
};

/** Cities users reach for first. Each one is a district or a published area. */
const POPULAR_CITIES = [
  "Kathmandu",
  "Pokhara",
  "Lalitpur",
  "Biratnagar",
  "Birgunj",
  "Butwal",
  "Nepalgunj",
  "Janakpur",
  "Gaur",
  "Bharatpur",
  "Hetauda",
  "Bhaktapur",
  "Dharan",
  "Damak",
  "Bhadrapur",
  "Dhangadhi",
  "Tulsipur",
  "Birendranagar",
  "Gulariya",
  "Rajbiraj",
  "Bhairahawa",
  "Ilam",
];

/** Results stay short here; the Directory screen is where you browse at length. */
const RESULT_LIMIT = 6;
const MIN_TERM = 2;

/**
 * Type a city, get the ambulance numbers published for it.
 *
 * It searches the bundled directory first — that always works, with no signal —
 * and quietly upgrades to the API's ranked matches when the service is
 * reachable, exactly like the Directory screen does.
 */
export function CitySearch({ onDirections, onOpenSource, onBrowseAll }: Props) {
  const recents = useRecents();
  const layout = useResponsive();
  const [query, setQuery] = useState("");
  const term = useDebouncedValue(query, 180).trim();
  const live = useLiveDirectory(term, "All");
  /** A phone scrolls the chips sideways; wider screens let them wrap. */
  const wrapChips = layout.device !== "phone";

  const results = useMemo(() => {
    if (term.length < MIN_TERM) {
      return [];
    }
    if (live.items) {
      return live.items.slice(0, RESULT_LIMIT);
    }
    return searchDirectory(term, { limit: RESULT_LIMIT });
  }, [term, live.items]);

  const searching = term.length >= MIN_TERM;

  const open = (item: AmbulanceListing, action: () => void) => {
    recents.push(item.id);
    action();
  };

  return (
    <Glass corner={radius.xl} intensity={55} sheen={glass.sheenStrong} style={styles.card}>
      <View style={styles.head}>
        <IconTile name="search" tone="primary" />
        <View style={styles.headText}>
          <Text style={styles.title}>Find numbers by city</Text>
          <Text style={styles.subtitle}>Type a city or district — Kathmandu, Pokhara, Biratnagar…</Text>
        </View>
      </View>

      <View style={styles.field}>
        <SearchField
          value={query}
          onChangeText={(text) => setQuery(cleanText(text))}
          placeholder="Search a city or district"
          accessibilityLabel="Search ambulance numbers by city"
        />
      </View>

      {!searching ? (
        wrapChips ? (
          <View style={[styles.chips, styles.chipsWrap]}>
            {POPULAR_CITIES.map((city) => (
              <Chip key={city} label={city} onPress={() => setQuery(city)} accessibilityLabel={`Search ${city}`} />
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {POPULAR_CITIES.map((city) => (
              <Chip key={city} label={city} onPress={() => setQuery(city)} accessibilityLabel={`Search ${city}`} />
            ))}
          </ScrollView>
        )
      ) : null}

      {searching ? (
        <View style={styles.results}>
          <Text style={styles.resultCount}>
            {results.length === 0
              ? `No published contact for “${term}”`
              : `${results.length} ${results.length === 1 ? "contact" : "contacts"} for “${term}”`}
          </Text>

          {results.map((item) => (
            <View key={item.id} style={styles.result}>
              <View style={styles.resultHead}>
                <View style={styles.resultText}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.resultPlace} numberOfLines={1}>
                    {listingLocation(item)}
                  </Text>
                </View>
                <PressScale
                  onPress={() => open(item, () => onDirections(item))}
                  haptic="light"
                  scaleTo={0.9}
                  style={styles.resultAction}
                  accessibilityRole="button"
                  accessibilityLabel={`Road directions to ${item.name}`}
                >
                  <Icon name="navigate" size={17} color={colors.inkSoft} />
                </PressScale>
                <PressScale
                  onPress={() => open(item, () => onOpenSource(item.source.url))}
                  haptic="none"
                  scaleTo={0.9}
                  style={styles.resultAction}
                  accessibilityRole="link"
                  accessibilityLabel={`Open the source page for ${item.name}`}
                >
                  <Icon name="external" size={16} color={colors.link} />
                </PressScale>
              </View>

              <View style={styles.numbers}>
                {item.phones.slice(0, 3).map((phone) => (
                  <PressScale
                    key={phone}
                    onPress={() => open(item, () => callPhone(phone))}
                    haptic="call"
                    style={styles.number}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${item.name} on ${phone}`}
                  >
                    <Icon name="phone" size={13} color={colors.primary} />
                    <Text style={styles.numberText}>{phone}</Text>
                  </PressScale>
                ))}
              </View>
            </View>
          ))}

          <PressScale
            onPress={onBrowseAll}
            haptic="light"
            style={styles.browseAll}
            accessibilityRole="button"
            accessibilityLabel="Browse every provider in the directory"
          >
            <Text style={styles.browseAllText}>
              {results.length === 0
                ? `Call the national number ${nationalAmbulanceNumber} or browse all providers`
                : "Browse all providers"}
            </Text>
            <Icon name="chevron" size={16} color={colors.primary} />
          </PressScale>
        </View>
      ) : null}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.md },

  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  headText: { flex: 1 },
  title: { color: colors.ink, fontSize: typography.size.lg, fontWeight: typography.weight.bold },
  subtitle: { color: colors.muted, fontSize: typography.size.sm, lineHeight: typography.lineHeight.sm, marginTop: 2 },

  field: { marginTop: spacing.md },

  chips: { gap: spacing.sm, paddingTop: spacing.md, paddingBottom: spacing.xxs },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap" },

  results: { marginTop: spacing.md, gap: spacing.sm },
  resultCount: { color: colors.neutral, fontSize: typography.size.sm, fontWeight: typography.weight.bold },

  result: {
    borderRadius: radius.md,
    backgroundColor: glass.tint,
    borderWidth: 1,
    borderColor: glass.border,
    padding: spacing.md,
  },
  resultHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  resultText: { flex: 1 },
  resultName: { color: colors.ink, fontSize: typography.size.md, fontWeight: typography.weight.bold },
  resultPlace: { color: colors.muted, fontSize: typography.size.sm, marginTop: 2 },
  resultAction: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: glass.tint,
  },

  numbers: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm + 2 },
  number: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm - 2,
    minHeight: 40,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md + 2,
    backgroundColor: "rgba(255,255,255,0.72)",
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  numberText: { color: colors.primaryDark, fontSize: typography.size.md, fontWeight: typography.weight.black, letterSpacing: 0.3 },

  browseAll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: 44,
    marginTop: spacing.xxs,
  },
  browseAllText: { color: colors.primary, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
});

import { readFileSync } from "node:fs";
import { haversineKm, roundKm } from "./domain/distance.js";
import { cleanText } from "./domain/validators.js";
import type {
  AmbLevel,
  AmbulanceListing,
  Centroid,
  DistrictDistance,
  EmergencyNumber,
  Province,
  ProvincePoliceOffice,
} from "./domain/types.js";

/**
 * The whole directory lives in memory.
 *
 * It is a few hundred rows of numbers that change rarely, so the fastest and
 * simplest design is to read the JSON snapshot once at start-up, build the
 * look-ups and the search index eagerly, and answer every query from arrays and
 * maps. There is no database to run, no query latency and no connection pool.
 *
 * The snapshot itself is generated from the app's `ambulanceDirectory.ts` (see
 * `scripts/build-dataset.mjs`), so the app and the API can never disagree.
 */

type DirectoryFile = {
  generatedFrom: string;
  generatedAt: string;
  count: number;
  items: AmbulanceListing[];
};

type ReferenceFile = {
  generatedFrom: string;
  generatedAt: string;
  nationalAmbulanceNumber: string;
  provinces: Province[];
  emergencyNumbers: EmergencyNumber[];
  provincePoliceOffices: ProvincePoliceOffice[];
};

type CentroidsFile = {
  generatedFrom: string;
  generatedAt: string;
  districtCentroids: Record<string, Centroid>;
};

/**
 * `dist/…` and `src/…` are both one level below the package root, so `../data`
 * resolves to the same committed snapshot whether the process runs from the
 * compiled output or straight from TypeScript.
 */
function readJson<T>(file: string): T {
  const url = new URL(`../data/${file}`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

const directoryFile = readJson<DirectoryFile>("directory.json");
const referenceFile = readJson<ReferenceFile>("reference.json");
const centroidsFile = readJson<CentroidsFile>("centroids.json");

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const providers: readonly AmbulanceListing[] = directoryFile.items;
export const provinces: readonly Province[] = referenceFile.provinces;
export const emergencyNumbers: readonly EmergencyNumber[] = referenceFile.emergencyNumbers;
export const provincePoliceOffices: readonly ProvincePoliceOffice[] = referenceFile.provincePoliceOffices;
export const nationalAmbulanceNumber: string = referenceFile.nationalAmbulanceNumber;
export const districtCentroids: Readonly<Record<string, Centroid>> = centroidsFile.districtCentroids;

/** Provenance for the served snapshot, surfaced by `/api/v1/stats`. */
export const datasetMeta = {
  generatedFrom: directoryFile.generatedFrom,
  generatedAt: directoryFile.generatedAt,
} as const;

// ---------------------------------------------------------------------------
// Prebuilt look-ups
// ---------------------------------------------------------------------------

const byId = new Map<string, AmbulanceListing>(providers.map((item) => [item.id, item]));

const byProvince = new Map<Province, AmbulanceListing[]>();
for (const item of providers) {
  const bucket = byProvince.get(item.province);
  if (bucket) {
    bucket.push(item);
  } else {
    byProvince.set(item.province, [item]);
  }
}

/** District → province, derived from the listings so it cannot fall out of step. */
const districtProvince = new Map<string, Province>();
for (const item of providers) {
  if (!districtProvince.has(item.district)) {
    districtProvince.set(item.district, item.province);
  }
}

type IndexedProvider = { item: AmbulanceListing; name: string; haystack: string };

/** Lower-cased search text is computed once, not per request. */
const searchIndex: IndexedProvider[] = providers.map((item) => ({
  item,
  name: item.name.toLowerCase(),
  haystack: [item.name, item.area ?? "", item.district, item.province, ...item.phones].join(" ").toLowerCase(),
}));

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export type ListQuery = {
  province?: Province | "All";
  district?: string;
  level?: AmbLevel;
  limit: number;
  offset: number;
};

export type Page<T> = {
  total: number;
  limit: number;
  offset: number;
  items: T[];
};

/** Filtered, paginated view of the directory in dataset order. */
export function listProviders(query: ListQuery): Page<AmbulanceListing> {
  const source =
    query.province && query.province !== "All" ? byProvince.get(query.province) ?? [] : providers;
  const district = query.district?.toLowerCase();

  const filtered = source.filter((item) => {
    if (district && item.district.toLowerCase() !== district) {
      return false;
    }
    if (query.level && item.level !== query.level) {
      return false;
    }
    return true;
  });

  return {
    total: filtered.length,
    limit: query.limit,
    offset: query.offset,
    items: filtered.slice(query.offset, query.offset + query.limit),
  };
}

export function getProvider(id: string): AmbulanceListing | undefined {
  return byId.get(id);
}

/**
 * Relevance score: an exact name beats a name prefix, which beats a name that
 * merely contains the term, which beats a match somewhere else (area, district,
 * province, phone number). Lower is better.
 */
function relevance(entry: IndexedProvider, needle: string): number {
  if (entry.name === needle) {
    return 0;
  }
  if (entry.name.startsWith(needle)) {
    return 1;
  }
  if (entry.name.includes(needle)) {
    return 2;
  }
  return 3;
}

export type SearchArgs = {
  query: string;
  province?: Province | "All";
  level?: AmbLevel;
  limit: number;
  offset: number;
};

/** Ranked free-text search over names, areas, districts and numbers. */
export function searchProviders(args: SearchArgs): Page<AmbulanceListing> {
  const needle = cleanText(args.query, 80).toLowerCase();
  if (!needle) {
    return { total: 0, limit: args.limit, offset: args.offset, items: [] };
  }

  const scored: { entry: IndexedProvider; score: number }[] = [];
  for (const entry of searchIndex) {
    if (args.province && args.province !== "All" && entry.item.province !== args.province) {
      continue;
    }
    if (args.level && entry.item.level !== args.level) {
      continue;
    }
    if (!entry.haystack.includes(needle)) {
      continue;
    }
    scored.push({ entry, score: relevance(entry, needle) });
  }

  scored.sort((a, b) => {
    if (a.score !== b.score) {
      return a.score - b.score;
    }
    return a.entry.item.name.localeCompare(b.entry.item.name);
  });

  return {
    total: scored.length,
    limit: args.limit,
    offset: args.offset,
    items: scored.slice(args.offset, args.offset + args.limit).map((row) => row.entry.item),
  };
}

/** Districts sorted by straight-line distance from a caller position. */
export function nearestDistricts(coords: { latitude: number; longitude: number }, limit: number): DistrictDistance[] {
  const ranked: DistrictDistance[] = [];
  for (const [district, centroid] of Object.entries(districtCentroids)) {
    const province = districtProvince.get(district);
    if (!province) {
      continue;
    }
    ranked.push({ district, province, distanceKm: roundKm(haversineKm(coords, centroid)) });
  }
  ranked.sort((a, b) => a.distanceKm - b.distanceKm);
  return ranked.slice(0, limit);
}

/**
 * The ambulance numbers that cover the caller, nearest district first. Local
 * (municipal / hospital) lines come before the district Red Cross chapter, which
 * is the always-present fallback covering the villages too.
 */
export function nearbyProviders(
  coords: { latitude: number; longitude: number },
  options: { radiusKm: number; limit: number; localLimit?: number; chapterLimit?: number },
): { districts: DistrictDistance[]; items: AmbulanceListing[] } {
  const { radiusKm, limit, localLimit = 4, chapterLimit = 2 } = options;
  const districts = nearestDistricts(coords, 5).filter((entry) => entry.distanceKm <= radiusKm);

  const items: AmbulanceListing[] = [];
  const seen = new Set<string>();
  const isChapter = (item: AmbulanceListing) => item.level === "district" || item.level === "province";

  for (const district of districts) {
    const inDistrict = providers.filter((item) => item.district === district.district);
    const ordered = [
      ...inDistrict.filter((item) => !isChapter(item)).slice(0, localLimit),
      ...inDistrict.filter(isChapter).slice(0, chapterLimit),
    ];
    for (const item of ordered) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        items.push(item);
      }
      if (items.length >= limit) {
        return { districts, items };
      }
    }
  }

  return { districts, items };
}

export type DatasetStats = {
  providers: number;
  provinces: number;
  districts: number;
  emergencyNumbers: number;
  policeOffices: number;
  byProvince: { province: Province; count: number }[];
  byLevel: { level: AmbLevel; count: number }[];
};

/** Headline counts, useful for the app's about screen and for monitoring. */
export function getStats(): DatasetStats {
  const levelCounts = new Map<AmbLevel, number>();
  for (const item of providers) {
    if (item.level) {
      levelCounts.set(item.level, (levelCounts.get(item.level) ?? 0) + 1);
    }
  }

  return {
    providers: providers.length,
    provinces: provinces.length,
    districts: districtProvince.size,
    emergencyNumbers: emergencyNumbers.length,
    policeOffices: provincePoliceOffices.length,
    byProvince: provinces.map((province) => ({ province, count: byProvince.get(province)?.length ?? 0 })),
    byLevel: [...levelCounts.entries()]
      .map(([level, count]) => ({ level, count }))
      .sort((a, b) => b.count - a.count),
  };
}

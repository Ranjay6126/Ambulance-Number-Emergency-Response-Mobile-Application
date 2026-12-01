/**
 * The shapes the API speaks. They mirror the mobile app's `ambulanceDirectory`
 * types on purpose: the app and the service must never disagree about what a
 * listing is, and a client that already has these types can reuse them.
 */

export type Province =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export const PROVINCES: Province[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

export type Source = {
  name: string;
  url: string;
};

/**
 * Administrative level of a listing, so a caller can be told what a number
 * actually covers: a district Red Cross chapter covers a whole district, a
 * municipality line covers that nagarpalika, and so on.
 */
export type AmbLevel =
  | "national"
  | "province"
  | "district"
  | "municipality"
  | "city"
  | "hospital"
  | "community";

export const AMB_LEVELS: AmbLevel[] = [
  "national",
  "province",
  "district",
  "municipality",
  "city",
  "hospital",
  "community",
];

export const LEVEL_LABEL: Record<AmbLevel, string> = {
  national: "National service",
  province: "Province chapter",
  district: "District chapter",
  municipality: "Municipality",
  city: "Metropolitan city",
  hospital: "Hospital",
  community: "Community service",
};

export type AmbulanceListing = {
  id: string;
  name: string;
  phones: string[];
  district: string;
  province: Province;
  /** Street / locality for a directions link. */
  area?: string;
  /** Administrative level this number covers, when known. */
  level?: AmbLevel;
  /** Short description when the source published one. */
  note?: string;
  source: Source;
};

export type EmergencyNumber = {
  id: string;
  label: string;
  number: string;
  description: string;
  source: Source;
};

export type ProvincePoliceOffice = {
  province: Province;
  city: string;
  phones: string[];
  districts: string;
  source: Source;
};

export type LatLng = { latitude: number; longitude: number };

/** Centroid keys are short in the dataset, so they stay `lat`/`lng`. */
export type Centroid = { lat: number; lng: number };

export type DistrictDistance = {
  district: string;
  province: Province;
  distanceKm: number;
};

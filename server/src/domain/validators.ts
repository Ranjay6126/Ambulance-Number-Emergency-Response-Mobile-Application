/**
 * Pure validation helpers, deliberately identical in behaviour to the ones the
 * mobile app applies before it dials or opens a link.
 *
 * Keeping the rules here — on the server side of the wire — means a number that
 * the API returns has already passed the same checks the app would apply, and a
 * bad source URL can never be handed out as if it were a plain web page.
 */

const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:", "tel:"]);
const MAX_URL_LENGTH = 2048;
const MAX_QUERY_LENGTH = 120;
/** Kept without the `g` flag so `.test()` stays stateless. */
const CONTROL_CHARACTER = /[\u0000-\u001F\u007F]/;
const CONTROL_CHARACTERS_ALL = /[\u0000-\u001F\u007F]/g;

/** Strip spaces, dashes and brackets so `tel:` links behave on every platform. */
export function dialableNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

/**
 * True for the numbers this app publishes: Nepal's three and four digit short
 * codes (100, 101, 102, 103, 1130, 1234), national numbers and international
 * numbers written with a leading "+".
 */
export function isValidPhone(phone: string): boolean {
  const number = dialableNumber(phone);
  if (number.startsWith("+")) {
    return /^\+[1-9]\d{6,14}$/.test(number);
  }
  return /^\d{3,12}$/.test(number);
}

/** Trim a free-text value and drop control characters before it is used. */
export function cleanText(value: string, maxLength = MAX_QUERY_LENGTH): string {
  return value.replace(CONTROL_CHARACTERS_ALL, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/**
 * Only http, https and tel links are considered safe. Web links need a host
 * with a dot in it and must not embed credentials (the classic
 * `https://trusted-looking.com@evil.example` trick).
 */
export function isSafeUrl(url: string): boolean {
  if (typeof url !== "string") {
    return false;
  }
  const value = url.trim();
  if (!value || value.length > MAX_URL_LENGTH) {
    return false;
  }
  if (CONTROL_CHARACTER.test(value)) {
    return false;
  }
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):(.+)$/.exec(value);
  if (!match) {
    return false;
  }
  const protocol = `${(match[1] ?? "").toLowerCase()}:`;
  if (!ALLOWED_PROTOCOLS.has(protocol)) {
    return false;
  }
  const rest = match[2] ?? "";
  if (protocol === "tel:") {
    return isValidPhone(rest);
  }
  const authority = /^\/\/([^/?#]*)/.exec(rest)?.[1];
  if (!authority || !authority.includes(".") || authority.includes("@")) {
    return false;
  }
  return true;
}

/** Metres of precision are dropped before a position is stored or logged. */
const COORDINATE_PRECISION = 4;

/** True when a position is a real, usable latitude/longitude pair. */
export function isValidPosition(coords: LatLngLike | null | undefined): boolean {
  if (!coords || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) {
    return false;
  }
  return Math.abs(coords.latitude) <= 90 && Math.abs(coords.longitude) <= 180;
}

type LatLngLike = { latitude: number; longitude: number };

/** Round a position to roughly 11 m, which is all routing and matching need. */
export function coarsenPosition(coords: LatLngLike): LatLngLike {
  return {
    latitude: Number(coords.latitude.toFixed(COORDINATE_PRECISION)),
    longitude: Number(coords.longitude.toFixed(COORDINATE_PRECISION)),
  };
}

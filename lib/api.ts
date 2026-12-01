import type { AmbulanceListing, Province } from "../ambulanceDirectory";

/**
 * A small, offline-safe client for the SwiftCare API.
 *
 * The app never *depends* on the network: the whole directory ships inside the
 * bundle and is always searched locally. When a base URL is configured
 * (`EXPO_PUBLIC_API_URL`) the same screens additionally ask the service, which
 * serves the very same snapshot with server-side ranking. An online user gets
 * fresh, ranked results; an offline user still gets every number.
 *
 * Nothing here throws. A timeout, a bad status or a malformed body all resolve
 * to `null`, and the caller falls back to the bundled directory — which is the
 * behaviour that keeps the app usable in an emergency with no signal.
 */

const REQUEST_TIMEOUT_MS = 5000;
/** The API rejects shorter terms, and they are faster to match locally anyway. */
const MIN_QUERY_LENGTH = 2;
/** The API caps `limit` at 50; asking for the maximum keeps province filters full. */
export const SEARCH_LIMIT = 50;

function normalizeBaseUrl(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

/** Configured API origin, or `null` when the app should stay purely offline. */
export const apiBaseUrl = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);
export const apiEnabled = apiBaseUrl !== null;

/** A listing is only trusted once its required fields have the right shape. */
function isListing(value: unknown): value is AmbulanceListing {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const item = value as Record<string, unknown>;
  const source = item.source as Record<string, unknown> | undefined;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    Array.isArray(item.phones) &&
    item.phones.every((phone) => typeof phone === "string") &&
    typeof item.district === "string" &&
    typeof item.province === "string" &&
    typeof source === "object" &&
    source !== null &&
    typeof source.url === "string"
  );
}

/**
 * One GET against the API. Returns the parsed body, or `null` for any failure —
 * including an upstream abort, so a superseded search never resolves twice.
 */
async function getJson(path: string, signal?: AbortSignal): Promise<unknown | null> {
  if (apiBaseUrl === null) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort);

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }
}

export type ApiSearchParams = {
  query: string;
  province?: Province | "All";
};

/**
 * Ranked matches from the API, or `null` when it is unreachable or the term is
 * too short to ask about. Callers keep their bundled results on `null`.
 */
export async function searchProviders(
  params: ApiSearchParams,
  signal?: AbortSignal,
): Promise<AmbulanceListing[] | null> {
  const query = params.query.trim();
  if (query.length < MIN_QUERY_LENGTH) {
    return null;
  }

  const search = new URLSearchParams({ q: query, limit: String(SEARCH_LIMIT) });
  if (params.province !== undefined && params.province !== "All") {
    search.set("province", params.province);
  }

  const body = await getJson(`/api/v1/search?${search.toString()}`, signal);
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return null;
  }
  return items.filter(isListing);
}

/** True when the service answers its liveness probe. Used to show a live badge. */
export async function pingApi(signal?: AbortSignal): Promise<boolean> {
  const body = await getJson("/healthz", signal);
  return typeof body === "object" && body !== null && (body as { status?: unknown }).status === "ok";
}

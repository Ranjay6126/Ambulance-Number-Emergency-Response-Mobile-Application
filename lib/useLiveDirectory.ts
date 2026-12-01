import { useEffect, useState } from "react";
import type { AmbulanceListing, Province } from "../ambulanceDirectory";
import { apiEnabled, pingApi, searchProviders } from "./api";

/**
 * Whether the visible results come from the API or the bundled directory.
 * `connecting` only ever appears while the first live request is in flight.
 */
export type LiveStatus = "offline" | "connecting" | "live";

export type LiveDirectory = {
  /** Ranked matches from the API, or `null` while the bundled list should be used. */
  items: AmbulanceListing[] | null;
  status: LiveStatus;
};

/**
 * The online half of the hybrid directory.
 *
 * It never blocks the UI: the caller renders bundled results immediately and
 * these simply replace them when a request succeeds. `items` returns to `null`
 * the moment the API cannot be reached, so the screens fall back automatically.
 */
export function useLiveDirectory(query: string, province: Province | "All"): LiveDirectory {
  const [items, setItems] = useState<AmbulanceListing[] | null>(null);
  const [status, setStatus] = useState<LiveStatus>(apiEnabled ? "connecting" : "offline");

  // One probe on mount, so the badge is honest even before the first search.
  useEffect(() => {
    if (!apiEnabled) {
      return;
    }
    let active = true;
    const controller = new AbortController();
    pingApi(controller.signal).then((reachable) => {
      if (active) {
        setStatus(reachable ? "live" : "offline");
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Re-query whenever the debounced term or the province filter changes.
  useEffect(() => {
    if (!apiEnabled) {
      setItems(null);
      return;
    }
    if (query.trim().length < 2) {
      setItems(null);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setStatus((current) => (current === "live" ? "live" : "connecting"));

    searchProviders({ query, province }, controller.signal).then((result) => {
      if (!active) {
        return;
      }
      setItems(result);
      setStatus(result === null ? "offline" : "live");
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query, province]);

  return { items, status };
}

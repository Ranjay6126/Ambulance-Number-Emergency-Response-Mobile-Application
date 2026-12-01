import type { RequestHandler } from "express";
import { config } from "../config.js";

/**
 * Cache policy for the directory.
 *
 * The data only changes when a new snapshot is committed, so responses are
 * cacheable and cheap to revalidate: Express already computes an ETag for every
 * JSON body, and a client that sends it back gets `304 Not Modified` with no
 * body. `stale-while-revalidate` lets a CDN — or the app's own HTTP cache —
 * keep serving the last good copy while refreshing in the background.
 *
 * `Vary: Accept-Encoding` stops a gzip response from being handed to a client
 * that cannot read it. When `CACHE_ENABLED` is `false` every response is
 * `no-store`, which is what you want while debugging.
 */
export function cacheControl(maxAgeSeconds: number): RequestHandler {
  const value =
    config.cacheEnabled && maxAgeSeconds > 0
      ? `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 4}`
      : "no-store";

  return (_req, res, next) => {
    res.setHeader("Cache-Control", value);
    res.setHeader("Vary", "Accept-Encoding");
    next();
  };
}

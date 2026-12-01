import { Router, type Request, type Response } from "express";
import { searchProviders, type Page } from "../repository.js";
import { AMB_LEVELS, PROVINCES, type AmbLevel, type AmbulanceListing, type Province } from "../domain/types.js";
import { cacheControl } from "../middleware/cache.js";
import { sendProblem } from "../http/problem.js";
import { firstValue, readEnum, readInt, withQuery } from "../http/query.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MIN_QUERY_LENGTH = 2;
const INTEGER_PATTERN = /^\d+$/;

function paginationLinks(req: Request, page: Page<AmbulanceListing>): { next?: string; prev?: string } {
  const links: { next?: string; prev?: string } = {};
  if (page.offset + page.limit < page.total) {
    links.next = withQuery(req, { limit: page.limit, offset: page.offset + page.limit });
  }
  if (page.offset > 0) {
    links.prev = withQuery(req, { limit: page.limit, offset: Math.max(0, page.offset - page.limit) });
  }
  return links;
}

/**
 * GET /api/v1/search?q=patan
 *
 * Ranked free-text search across names, areas, districts, provinces and the
 * numbers themselves. Results are ordered so an exact name wins, then a name
 * prefix, then a name that contains the term, then a match anywhere else — a
 * caller searching "patan" gets Patan Hospital before a service that merely
 * sits in Patan.
 */
export const searchRouter = Router();

// Results for a given term are stable until the snapshot changes.
searchRouter.use(cacheControl(60));

searchRouter.get("/", (req: Request, res: Response) => {
  const query = (firstValue(req.query.q) ?? firstValue(req.query.query) ?? "").trim();

  if (query.length === 0) {
    sendProblem(res, 400, "Missing query", "Provide a search term in `q`, for example `/api/v1/search?q=patan`.");
    return;
  }
  if (query.length < MIN_QUERY_LENGTH) {
    sendProblem(res, 400, "Query too short", `A search term needs at least ${MIN_QUERY_LENGTH} characters.`);
    return;
  }
  if (query.length > 80) {
    sendProblem(res, 400, "Query too long", "A search term may be at most 80 characters.");
    return;
  }

  const rawLimit = firstValue(req.query.limit);
  const rawOffset = firstValue(req.query.offset);
  for (const raw of [rawLimit, rawOffset]) {
    if (raw !== undefined && raw.trim() !== "" && !INTEGER_PATTERN.test(raw.trim())) {
      sendProblem(res, 400, "Invalid pagination", "`limit` and `offset` must be non-negative whole numbers.");
      return;
    }
  }

  const limit = readInt(req.query.limit, { fallback: DEFAULT_LIMIT, min: 1, max: MAX_LIMIT });
  const offset = readInt(req.query.offset, { fallback: 0, min: 0, max: 1_000_000 });
  const province = readEnum<Province>(req.query.province, PROVINCES) ?? "All";
  const level = readEnum<AmbLevel>(req.query.level, AMB_LEVELS);

  const page = searchProviders({ query, province, level, limit, offset });

  res.json({
    query,
    total: page.total,
    count: page.items.length,
    limit: page.limit,
    offset: page.offset,
    items: page.items,
    links: paginationLinks(req, page),
  });
});

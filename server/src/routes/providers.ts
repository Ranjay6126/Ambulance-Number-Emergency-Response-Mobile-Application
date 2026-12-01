import { Router, type Request, type Response } from "express";
import { getProvider, listProviders, type Page } from "../repository.js";
import { AMB_LEVELS, PROVINCES, type AmbLevel, type AmbulanceListing, type Province } from "../domain/types.js";
import { cacheControl } from "../middleware/cache.js";
import { sendProblem } from "../http/problem.js";
import { firstValue, readEnum, readInt, withQuery } from "../http/query.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
/** Tests `limit`/`offset`-style integer parameters before they are coerced. */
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

/** True when the parameter was supplied but is not a plain non-negative integer. */
function isMalformed(value: unknown): boolean {
  const raw = firstValue(value);
  return raw !== undefined && raw.trim() !== "" && !INTEGER_PATTERN.test(raw.trim());
}

/**
 * GET /api/v1/providers
 *
 * The whole directory, filtered by province, district or administrative level
 * and returned a page at a time. An unrecognised filter value yields an empty
 * page rather than an error, so a client never has to special-case "no such
 * province"; a malformed *type* is reported as a 400 problem document.
 */
export const providersRouter = Router();

// Listings shift only with a new snapshot; a minute of caching is a safe win.
providersRouter.use(cacheControl(60));

providersRouter.get("/", (req: Request, res: Response) => {
  if (isMalformed(req.query.limit) || isMalformed(req.query.offset)) {
    sendProblem(res, 400, "Invalid pagination", "`limit` and `offset` must be non-negative whole numbers.");
    return;
  }

  const limit = readInt(req.query.limit, { fallback: DEFAULT_LIMIT, min: 1, max: MAX_LIMIT });
  const offset = readInt(req.query.offset, { fallback: 0, min: 0, max: 1_000_000 });
  const province = readEnum<Province>(req.query.province, PROVINCES) ?? "All";
  const level = readEnum<AmbLevel>(req.query.level, AMB_LEVELS);
  const rawDistrict = firstValue(req.query.district);
  const district = rawDistrict && rawDistrict.trim() ? rawDistrict.trim() : undefined;

  const page = listProviders({ province, district, level, limit, offset });

  res.json({
    total: page.total,
    count: page.items.length,
    limit: page.limit,
    offset: page.offset,
    items: page.items,
    links: paginationLinks(req, page),
  });
});

/** GET /api/v1/providers/:id — a single listing, or a 404 problem document. */
providersRouter.get("/:id", (req: Request, res: Response) => {
  const id = req.params.id ?? "";
  const item = getProvider(id);
  if (!item) {
    sendProblem(res, 404, "Provider not found", `No directory entry has the id "${id}".`);
    return;
  }
  res.json({ item });
});

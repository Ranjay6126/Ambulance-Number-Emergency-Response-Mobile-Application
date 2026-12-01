import type { Request } from "express";

/**
 * Small readers for query-string values.
 *
 * Query parameters arrive as strings (or arrays of strings, if a caller repeats
 * one). These helpers coerce them into bounded numbers and enums, falling back
 * to a default rather than throwing — the caller decides whether an unusable
 * value is worth a 400.
 */

export function firstValue(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return undefined;
}

export function readInt(
  value: unknown,
  { fallback, min, max }: { fallback: number; min: number; max: number },
): number {
  const raw = firstValue(value);
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(Math.max(parsed, min), max);
}

export function readNumber(value: unknown): number | undefined {
  const raw = firstValue(value);
  if (raw === undefined || raw.trim() === "") {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Match a value against a fixed set, case-insensitively. */
export function readEnum<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  const raw = firstValue(value);
  if (raw === undefined) {
    return undefined;
  }
  const needle = raw.trim().toLowerCase();
  return allowed.find((option) => option.toLowerCase() === needle);
}

/** The absolute URL of the current request, without its query string. */
export function requestBaseUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}${req.originalUrl.split("?")[0] ?? req.path}`;
}

/** Re-build the current URL with `changes` applied to its query string. */
export function withQuery(req: Request, changes: Record<string, string | number>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") {
      params.set(key, value);
    }
  }
  for (const [key, value] of Object.entries(changes)) {
    params.set(key, String(value));
  }
  return `${requestBaseUrl(req)}?${params.toString()}`;
}

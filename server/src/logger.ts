import pino from "pino";
import { config } from "./config.js";
import { SERVICE_NAME, SERVICE_VERSION } from "./meta.js";

/**
 * Structured application log. Every line is newline-delimited JSON so a log
 * collector can index it, and the `service`/`version` fields ride on every line
 * which makes a multi-service stream searchable without extra plumbing. Set
 * LOG_LEVEL=debug locally to see per-request detail.
 */
export const logger = pino({
  level: config.logLevel,
  base: { service: SERVICE_NAME, version: SERVICE_VERSION, env: config.env },
  timestamp: pino.stdTimeFunctions.isoTime,
  // Never let a credential reach the log, even if a client sends one.
  redact: { paths: ["req.headers.authorization", "req.headers.cookie"], remove: true },
});

import cors, { type CorsOptions } from "cors";
import helmet from "helmet";
import { config } from "../config.js";

/**
 * Security and transport headers for a read-only JSON API.
 *
 * `helmet` sets the standard hardening headers. The default Content-Security-
 * Policy is meant for HTML documents, and this service never returns one, so it
 * is switched off rather than shipping a policy that protects nothing. The
 * cross-origin resource policy is relaxed to `cross-origin` so the web build of
 * the app (a different origin) can read the JSON — the API is public data.
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

/**
 * CORS. In production `CORS_ORIGIN` is a comma-separated allow-list; in
 * development it defaults to `*`. Only the read verbs this service implements
 * are advertised, and preflight answers are cached for a day.
 */
const corsOptions: CorsOptions = {
  origin: config.corsOrigins === true ? true : config.corsOrigins,
  methods: ["GET", "HEAD", "OPTIONS"],
  maxAge: 86_400,
  optionsSuccessStatus: 204,
};

export const corsMiddleware = cors(corsOptions);

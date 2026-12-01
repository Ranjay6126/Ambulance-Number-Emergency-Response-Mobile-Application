import compression from "compression";
import express, { type Express, type Request, type Response } from "express";
import { config } from "./config.js";
import { API_PREFIX, SERVICE_NAME, SERVICE_VERSION } from "./meta.js";
import { cacheControl } from "./middleware/cache.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { httpLogger } from "./middleware/httpLogger.js";
import { apiRateLimit } from "./middleware/rateLimit.js";
import { corsMiddleware, securityHeaders } from "./middleware/security.js";
import { openApiDocument } from "./openapi.js";
import { healthRouter } from "./routes/health.js";
import { createApiRouter } from "./routes/index.js";

/**
 * The SwiftCare emergency directory API.
 *
 * The mobile app already ships the whole directory, so it works with no
 * network at all. This service exists for everything that benefits from being
 * server-side: cross-device search, ranking, statistics and a single place to
 * correct or extend a number without shipping a new app build.
 *
 * This module wires the Express application together. It deliberately owns no
 * data of its own — the repository and route layers are mounted here.
 */

export function createApp(): Express {
  const app = express();

  // Express advertises itself by default; there is no reason to.
  app.disable("x-powered-by");
  // Behind one reverse proxy in production, so the client IP used for rate
  // limiting is the real one; trusting every hop would let a caller spoof it.
  app.set("trust proxy", config.isProduction ? 1 : false);
  // Weak ETags are safe with gzip and let every JSON body be revalidated.
  app.set("etag", "weak");

  // Hardening headers, CORS and gzip, applied to every response.
  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(compression());

  // One structured log line per request, with a correlation id.
  app.use(httpLogger);

  // Throttle before doing any work; health probes are exempt.
  app.use(apiRateLimit);

  // Requests are tiny JSON-free GETs, so a small cap is generous.
  app.use(express.json({ limit: "16kb" }));

  app.get("/", cacheControl(300), (_req: Request, res: Response) => {
    res.json({
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      status: "ok",
      api: API_PREFIX,
      health: "/healthz",
      openapi: "/openapi.json",
    });
  });

  app.get("/openapi.json", cacheControl(300), (_req: Request, res: Response) => {
    res.type("application/json").send(openApiDocument);
  });

  app.use(healthRouter);

  app.use(API_PREFIX, createApiRouter());

  // Nothing matched: answer in JSON, then funnel every error through one place.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

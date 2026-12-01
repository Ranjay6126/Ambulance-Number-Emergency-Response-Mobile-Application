import express, { type Express, type Request, type Response } from "express";
import { API_PREFIX, SERVICE_NAME, SERVICE_VERSION } from "./meta.js";
import { httpLogger } from "./middleware/httpLogger.js";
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
  app.set("trust proxy", true);

  // One structured log line per request, with a correlation id.
  app.use(httpLogger);

  // Requests are tiny JSON-free GETs, so a small cap is generous.
  app.use(express.json({ limit: "16kb" }));

  app.get("/", (_req: Request, res: Response) => {
    res.json({
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      status: "ok",
      api: API_PREFIX,
      health: "/healthz",
    });
  });

  app.use(healthRouter);

  app.use(API_PREFIX, createApiRouter());

  return app;
}

import express, { type Express, type Request, type Response } from "express";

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

export const SERVICE_NAME = "swiftcare-api";
export const SERVICE_VERSION = "1.0.0";
export const API_PREFIX = "/api/v1";

export function createApp(): Express {
  const app = express();

  // Express advertises itself by default; there is no reason to.
  app.disable("x-powered-by");
  app.set("trust proxy", true);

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

  return app;
}

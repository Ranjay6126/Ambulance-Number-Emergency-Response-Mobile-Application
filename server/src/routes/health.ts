import { Router, type Request, type Response } from "express";
import { SERVICE_NAME, SERVICE_VERSION } from "../meta.js";
import { datasetMeta, getStats } from "../repository.js";
import { cacheControl } from "../middleware/cache.js";

/**
 * Operational probes, mounted at the service root rather than under the API
 * prefix so a platform health check does not have to know the API version.
 *
 * `/healthz` is liveness: the process answered, so it is alive.
 * `/readyz` is readiness: the directory actually loaded, so the instance can
 * serve traffic. Readiness reports 503 when the dataset is missing or empty, so
 * a bad deploy is pulled out of rotation instead of serving blanks.
 */
export const healthRouter = Router();

// Probes carry live counters; never let a cache answer for one.
healthRouter.use(cacheControl(0));

const startedAt = Date.now();

healthRouter.get("/healthz", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
  });
});

healthRouter.get("/readyz", (_req: Request, res: Response) => {
  const stats = getStats();
  const ready = stats.providers > 0 && stats.provinces > 0;
  res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "unavailable",
    checks: {
      directory: stats.providers > 0 ? "ok" : "empty",
      providers: stats.providers,
      districts: stats.districts,
      provinces: stats.provinces,
      dataset: datasetMeta.generatedAt,
    },
  });
});

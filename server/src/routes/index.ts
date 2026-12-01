import { Router } from "express";
import { providersRouter } from "./providers.js";
import { referenceRouter } from "./reference.js";
import { searchRouter } from "./search.js";

/**
 * Every data endpoint, mounted once under the API prefix. Each resource gets a
 * tiny router of its own so the surface stays readable as it grows.
 */
export function createApiRouter(): Router {
  const router = Router();
  router.use("/providers", providersRouter);
  router.use("/search", searchRouter);
  router.use(referenceRouter);
  return router;
}

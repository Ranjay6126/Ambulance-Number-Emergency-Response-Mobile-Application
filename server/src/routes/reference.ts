import { Router, type Request, type Response } from "express";
import {
  datasetMeta,
  emergencyNumbers,
  getStats,
  nationalAmbulanceNumber,
  provincePoliceOffices,
} from "../repository.js";
import { cacheControl } from "../middleware/cache.js";

/**
 * Reference data: the short list of numbers and facts that frame the directory.
 *
 * These change far less often than the listings themselves, so the app can pull
 * them once and cache them: the national dispatch number, the emergency short
 * codes, the seven provinces with their listing counts, the provincial police
 * offices and the headline statistics. Everything is read from the same
 * committed snapshot as the listings, so nothing here can drift.
 */
export const referenceRouter = Router();

// Reference facts change even less often than listings; cache them for longer.
referenceRouter.use(cacheControl(300));

referenceRouter.get("/provinces", (_req: Request, res: Response) => {
  const stats = getStats();
  res.json({
    count: stats.byProvince.length,
    items: stats.byProvince,
  });
});

referenceRouter.get("/emergency-numbers", (_req: Request, res: Response) => {
  res.json({
    nationalAmbulanceNumber,
    count: emergencyNumbers.length,
    items: emergencyNumbers,
  });
});

referenceRouter.get("/police-offices", (_req: Request, res: Response) => {
  res.json({
    count: provincePoliceOffices.length,
    items: provincePoliceOffices,
  });
});

referenceRouter.get("/stats", (_req: Request, res: Response) => {
  res.json({
    ...getStats(),
    nationalAmbulanceNumber,
    dataset: datasetMeta,
  });
});

import rateLimit from "express-rate-limit";
import { config } from "../config.js";
import { sendProblem } from "../http/problem.js";

/**
 * A generous per-IP ceiling.
 *
 * The dataset is small and mostly cached, so the limit exists to blunt a runaway
 * client or a scraping loop, not to meter normal use. Health probes are exempt:
 * a platform check must never be locked out. A rejected request still gets the
 * same RFC 9457 shape as every other error, so a client handles it uniformly.
 */
export const apiRateLimit = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.path === "/healthz" || req.path === "/readyz",
  handler: (_req, res) => {
    sendProblem(
      res,
      429,
      "Too many requests",
      "This service allows a limited number of requests per minute. Retry shortly.",
    );
  },
});

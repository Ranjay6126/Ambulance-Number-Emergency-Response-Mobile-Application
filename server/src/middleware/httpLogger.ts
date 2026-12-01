import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import { logger } from "../logger.js";

const MAX_REQUEST_ID_LENGTH = 128;

/**
 * One log line per request, plus a correlation id.
 *
 * A client (or an upstream proxy) may propose an id in `X-Request-Id`; we keep
 * it so a trace can be followed across systems, but only when it is a short,
 * sane string. Otherwise we mint a UUID. The id is always echoed back in the
 * response header so a user reporting a problem can quote it.
 */
export const httpLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const inbound = req.headers["x-request-id"];
    const id = typeof inbound === "string" && inbound.length > 0 && inbound.length <= MAX_REQUEST_ID_LENGTH
      ? inbound
      : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  customLogLevel: (_req, res, error) => {
    if (error || res.statusCode >= 500) {
      return "error";
    }
    if (res.statusCode >= 400) {
      return "warn";
    }
    return "info";
  },
  // Liveness probes are frequent and uninteresting; keep them out of the log.
  autoLogging: { ignore: (req) => req.url === "/healthz" || req.url === "/readyz" },
});

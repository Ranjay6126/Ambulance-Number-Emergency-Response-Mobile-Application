import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "../logger.js";
import { sendProblem } from "../http/problem.js";

/**
 * A request that matched no route should still get JSON.
 *
 * Without this, Express answers with its default HTML "Cannot GET /x" page —
 * text a JSON client cannot parse. Here it becomes the same RFC 9457 problem
 * document as every other error, and because the handler sits at the very end
 * of the chain it is also correct for methods no router implements (a POST to a
 * read-only endpoint, for example).
 */
export const notFoundHandler: RequestHandler = (req, res) => {
  sendProblem(res, 404, "Not found", `No route matches ${req.method} ${req.path}.`);
};

type HttpError = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
};

/**
 * The catch-all error handler: the last middleware in the chain.
 *
 * Anything thrown or rejected inside a route lands here and leaves as a problem
 * document. A malformed JSON body is reported as a 400 the client can fix;
 * anything else is a 500 whose real cause is written to the log and never sent
 * to the caller. A response that already started streaming is handed back to
 * Express, since at that point the status line is long gone.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const error = err as HttpError;
  const status =
    typeof error.status === "number"
      ? error.status
      : typeof error.statusCode === "number"
        ? error.statusCode
        : 500;

  if (status === 400 && error.type === "entity.parse.failed") {
    sendProblem(res, 400, "Malformed request body", "The request body is not valid JSON.");
    return;
  }

  if (status >= 500) {
    logger.error({ err: error }, "unhandled error");
    sendProblem(res, 500, "Internal server error", "Something went wrong on our side. Please retry.");
    return;
  }

  sendProblem(res, status, error.message || "Request failed");
};

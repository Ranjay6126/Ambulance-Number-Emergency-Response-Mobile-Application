import type { Response } from "express";

/**
 * Errors are returned as `application/problem+json` (RFC 9457), so a client can
 * branch on a stable `status`/`title` pair instead of guessing at an HTML error
 * page. The `instance` and `requestId` fields tie a report back to a log line.
 */

export type ProblemBody = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  requestId?: string;
};

export function sendProblem(res: Response, status: number, title: string, detail?: string): void {
  const body: ProblemBody = {
    type: "about:blank",
    title,
    status,
    ...(detail === undefined ? {} : { detail }),
    instance: res.req?.originalUrl,
  };

  const requestId = res.getHeader("X-Request-Id");
  if (typeof requestId === "string") {
    body.requestId = requestId;
  }

  res.status(status).type("application/problem+json").json(body);
}

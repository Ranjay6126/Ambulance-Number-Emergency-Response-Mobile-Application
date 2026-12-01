import assert from "node:assert/strict";
import http from "node:http";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";

// Silence per-request logging before the app (and its logger) is imported, so
// the test output stays readable. The dynamic import below is what makes that
// ordering possible.
process.env.LOG_LEVEL = "silent";

const { createApp } = await import("../src/app.js");

let server!: Server;
let base = "";
let port = 0;

before(async () => {
  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("server did not bind a port");
  }
  port = address.port;
  base = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const get = (path: string, headers?: Record<string, string>) => fetch(`${base}${path}`, { headers });

/**
 * `fetch()` always sends `cache-control: no-cache`, which by design defeats a
 * conditional request, so the ETag/304 behaviour is checked over a raw socket.
 */
function httpGet(path: string, headers: Record<string, string> = {}): Promise<{ status: number; etag?: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path, headers }, (res) => {
      res.resume();
      res.on("end", () => resolve({ status: res.statusCode ?? 0, etag: res.headers.etag }));
    });
    req.on("error", reject);
    req.end();
  });
}

describe("service root", () => {
  it("announces the service and the API prefix", async () => {
    const res = await get("/");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { service: string; api: string };
    assert.equal(body.service, "swiftcare-api");
    assert.equal(body.api, "/api/v1");
  });
});

describe("openapi document", () => {
  it("serves a valid OpenAPI description", async () => {
    const res = await get("/openapi.json");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { openapi: string; paths: Record<string, unknown> };
    assert.match(body.openapi, /^3\.1/);
    assert.ok(Object.keys(body.paths).length >= 8);
  });
});

describe("health probes", () => {
  it("reports liveness and forbids caching", async () => {
    const res = await get("/healthz");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("reports readiness with the loaded counts", async () => {
    const res = await get("/readyz");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string; checks: { providers: number } };
    assert.equal(body.status, "ready");
    assert.ok(body.checks.providers > 0);
  });
});

describe("GET /api/v1/providers", () => {
  it("returns a page with a next link", async () => {
    const res = await get("/api/v1/providers?limit=3");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { items: unknown[]; total: number; links: { next?: string } };
    assert.equal(body.items.length, 3);
    assert.ok(body.total > 3);
    assert.ok(body.links.next);
  });

  it("rejects a malformed limit with a problem document", async () => {
    const res = await get("/api/v1/providers?limit=abc");
    assert.equal(res.status, 400);
    assert.match(res.headers.get("content-type") ?? "", /application\/problem\+json/);
    const body = (await res.json()) as { title: string; status: number };
    assert.equal(body.status, 400);
    assert.equal(body.title, "Invalid pagination");
  });

  it("returns a 404 problem document for an unknown id", async () => {
    const res = await get("/api/v1/providers/no-such-id");
    assert.equal(res.status, 404);
    const body = (await res.json()) as { title: string };
    assert.equal(body.title, "Provider not found");
  });
});

describe("GET /api/v1/search", () => {
  it("requires a search term", async () => {
    const res = await get("/api/v1/search");
    assert.equal(res.status, 400);
    const body = (await res.json()) as { title: string };
    assert.equal(body.title, "Missing query");
  });

  it("ranks a name match first", async () => {
    const res = await get("/api/v1/search?q=patan");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { items: { name: string }[]; total: number };
    assert.ok(body.total >= 1);
    assert.match(body.items[0]?.name ?? "", /Patan/i);
  });
});

describe("reference endpoints", () => {
  it("lists Nepal's seven provinces", async () => {
    const res = await get("/api/v1/provinces");
    assert.equal(res.status, 200);
    const body = (await res.json()) as { count: number };
    assert.equal(body.count, 7);
  });

  it("exposes the national ambulance number", async () => {
    const res = await get("/api/v1/emergency-numbers");
    const body = (await res.json()) as { nationalAmbulanceNumber: string };
    assert.equal(body.nationalAmbulanceNumber, "102");
  });
});

describe("caching", () => {
  it("revalidates with the ETag and answers 304", async () => {
    const first = await httpGet("/api/v1/stats");
    assert.equal(first.status, 200);
    assert.ok(first.etag);
    const second = await httpGet("/api/v1/stats", { "If-None-Match": first.etag ?? "" });
    assert.equal(second.status, 304);
  });

  it("sets a public cache policy on reference data", async () => {
    const res = await get("/api/v1/provinces");
    assert.match(res.headers.get("cache-control") ?? "", /max-age=300/);
  });
});

describe("unknown routes", () => {
  it("answers 404 in JSON rather than HTML", async () => {
    const res = await get("/nope");
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type") ?? "", /application\/problem\+json/);
  });
});

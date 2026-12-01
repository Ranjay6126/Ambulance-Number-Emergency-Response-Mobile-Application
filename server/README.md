# SwiftCare API

Nepal ambulance, hospital, district and emergency numbers as a fast, cacheable
REST service. The mobile app already ships the whole directory so it works with
no network at all; this service adds cross-device search, ranking and
statistics, and is the one place to correct or extend a number without shipping
a new app build.

- **Stack:** Node 20+, TypeScript, Express
- **Data:** an in-memory snapshot generated from the app's own
  `ambulanceDirectory.ts`, so the app and the API can never disagree
- **No database:** a few hundred rows that change rarely are read once at
  start-up and served from prebuilt maps

## Quick start

```bash
cd server
npm install

npm run dev          # watch mode on http://localhost:4000
npm test             # unit and HTTP tests (node:test)
npm run typecheck    # types, including the tests
npm run build        # compile to dist/
npm start            # run the compiled service
```

With no configuration at all the service listens on `0.0.0.0:4000` and serves
the committed dataset.

```bash
curl http://localhost:4000/api/v1/stats
curl "http://localhost:4000/api/v1/search?q=patan"
```

## Endpoints

All data lives under the versioned prefix `/api/v1`.

| Method | Path                          | Description                                          |
| ------ | ----------------------------- | ---------------------------------------------------- |
| GET    | `/`                           | Service name, version and links                      |
| GET    | `/healthz`                    | Liveness probe                                       |
| GET    | `/readyz`                     | Readiness probe (503 until the directory loads)      |
| GET    | `/openapi.json`               | This API's OpenAPI description                       |
| GET    | `/api/v1/providers`           | Listings, filtered and paged                         |
| GET    | `/api/v1/providers/{id}`      | One listing, or a 404 problem document                |
| GET    | `/api/v1/search`              | Ranked free-text search (`q` is required)            |
| GET    | `/api/v1/provinces`           | The seven provinces with listing counts              |
| GET    | `/api/v1/emergency-numbers`   | Emergency short codes and the national `102`         |
| GET    | `/api/v1/police-offices`      | Provincial police offices                            |
| GET    | `/api/v1/stats`               | Headline counts and dataset provenance               |

`/api/v1/providers` accepts `province`, `district`, `level`, `limit` (max 100)
and `offset`. `/api/v1/search` accepts `q` (2–80 characters) plus `province`,
`level`, `limit` (max 50) and `offset`.

### Errors

Every error is an RFC 9457 problem document with the media type
`application/problem+json`, so a client branches on a stable `status`/`title`
pair instead of parsing an HTML page:

```json
{
  "type": "about:blank",
  "title": "Provider not found",
  "status": 404,
  "detail": "No directory entry has the id \"nope\".",
  "instance": "/api/v1/providers/nope",
  "requestId": "8a32410d-01d4-407a-85cd-ef87319362fd"
}
```

`requestId` matches the `X-Request-Id` response header and a structured log
line, so a reported problem can be traced.

### Caching

Responses carry a weak `ETag` and a `Cache-Control` policy (listings for a
minute, reference data for five). Send the `ETag` back in `If-None-Match` to get
a `304 Not Modified` with no body:

```bash
ETAG=$(curl -sI http://localhost:4000/api/v1/stats | tr -d '\r' | awk -F': ' '/^etag/{print $2}')
curl -s -o /dev/null -w '%{http_code}\n' -H "If-None-Match: $ETAG" http://localhost:4000/api/v1/stats
# 304
```

## Configuration

Every knob is read and validated once at start-up (see `src/config.ts`); a
mis-typed value is a boot failure with a readable message, not a mystery at
request time. Copy `.env.example` to `.env` to override any of them.

| Variable                | Default       | Notes                                            |
| ----------------------- | ------------- | ------------------------------------------------ |
| `NODE_ENV`              | `development` | `production` trusts one proxy hop for client IPs  |
| `PORT`                  | `4000`        |                                                  |
| `HOST`                  | `0.0.0.0`     |                                                  |
| `LOG_LEVEL`             | `info`        | `silent` turns request logging off               |
| `CORS_ORIGIN`           | `*`           | Comma-separated allow-list, or `*`               |
| `RATE_LIMIT_MAX`        | `300`         | Requests per window, per client IP               |
| `RATE_LIMIT_WINDOW_MS`  | `60000`       |                                                  |
| `CACHE_ENABLED`         | `true`        | `false` sends `no-store`, handy while debugging   |

## The dataset

The JSON snapshot the API serves (`data/directory.json`, `data/reference.json`,
`data/centroids.json`) is **generated**, never hand-edited:

```bash
npm run dataset:build
```

That script bundles the app's `ambulanceDirectory.ts` for Node, stubs out the
`react-native` calls it makes, and asserts the snapshot is not accidentally
empty. Because the API is built from the app's own source of truth, the two can
never drift apart. Commit the regenerated snapshot alongside the change that
caused it.

## Docker

```bash
docker build -t swiftcare-api .
docker run --rm -p 4000:4000 swiftcare-api
```

The image is multi-stage, runs as the unprivileged `node` user, carries only
production dependencies, and declares a `HEALTHCHECK` against `/healthz`.

## Layout

```
src/
  config.ts        validated environment
  logger.ts        pino logger
  meta.ts          service name, version and API prefix
  openapi.ts       the served OpenAPI document
  repository.ts    the in-memory dataset and every query over it
  app.ts           Express wiring
  index.ts         process bootstrap and graceful shutdown
  domain/          pure types, validators and distance maths
  http/            problem documents and query-string readers
  middleware/      logging, security, rate limiting, caching, errors
  routes/          one small router per resource
data/              the committed, generated snapshot
tests/             node:test suites for the domain, repository and routes
```

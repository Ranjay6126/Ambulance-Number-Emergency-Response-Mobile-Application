import { readFileSync } from "node:fs";

/**
 * The OpenAPI description of this service, read once at start-up.
 *
 * It lives at the package root, one level below `src/` and `dist/` alike, so
 * `../openapi.json` resolves the same way whether the process runs from
 * TypeScript or the compiled output. Serving the document lets a client
 * generate types or explore the API without reading the source.
 */
export const openApiDocument: string = readFileSync(new URL("../openapi.json", import.meta.url), "utf8");

/**
 * Export the app's directory data to JSON for the API to serve.
 *
 * The mobile app's `ambulanceDirectory.ts` is the single source of truth for
 * every number. Rather than transcribe it a second time — and risk the app and
 * the API drifting apart — this script bundles that module for Node (stubbing
 * `react-native`), reads the values it exports, and writes them to `data/*.json`.
 *
 * The JSON is committed, so the API has no build-time dependency on the app and
 * no runtime dependency on React Native. Re-run with `npm run dataset:build`
 * whenever a number changes, then commit the refreshed files.
 */

import path from "node:path";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, "..");
const repoRoot = path.resolve(serverRoot, "..");

const entry = path.join(repoRoot, "ambulanceDirectory.ts");
const stub = path.join(here, "rn-stub.cjs");
const outputDir = path.join(serverRoot, "data");

/** Bundle the TypeScript directory module into a temporary ESM file we can import. */
async function loadDirectoryModule() {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    write: false,
    logLevel: "warning",
    alias: { "react-native": stub },
  });

  const code = result.outputFiles[0]?.text;
  if (!code) {
    throw new Error("esbuild produced no output for the directory module");
  }

  const tempFile = path.join(os.tmpdir(), `swiftcare-directory-${process.pid}-${Date.now()}.mjs`);
  await writeFile(tempFile, code, "utf8");
  try {
    return await import(pathToFileURL(tempFile).href);
  } finally {
    await rm(tempFile, { force: true });
  }
}

function assertCount(label, value, minimum) {
  if (!Array.isArray(value) || value.length < minimum) {
    throw new Error(`${label} looks wrong: expected at least ${minimum} entries, got ${value?.length}`);
  }
}

async function main() {
  const directory = await loadDirectoryModule();

  const listings = directory.ambulanceDirectory;
  const emergencyNumbers = directory.emergencyNumbers;
  const policeOffices = directory.provincePoliceOffices;
  const provinces = directory.provinces;
  const centroids = directory.districtCentroids;

  assertCount("ambulanceDirectory", listings, 100);
  assertCount("emergencyNumbers", emergencyNumbers, 5);
  assertCount("provincePoliceOffices", policeOffices, 5);
  assertCount("provinces", provinces, 7);
  if (!centroids || typeof centroids !== "object" || Object.keys(centroids).length < 70) {
    throw new Error("districtCentroids look wrong: expected at least 70 districts");
  }

  const generatedAt = new Date().toISOString();
  const provenance = { generatedFrom: "ambulanceDirectory.ts", generatedAt };

  await mkdir(outputDir, { recursive: true });

  await writeFile(
    path.join(outputDir, "directory.json"),
    JSON.stringify({ ...provenance, count: listings.length, items: listings }, null, 2) + "\n",
    "utf8",
  );

  await writeFile(
    path.join(outputDir, "reference.json"),
    JSON.stringify(
      {
        ...provenance,
        nationalAmbulanceNumber: directory.nationalAmbulanceNumber,
        provinces,
        emergencyNumbers,
        provincePoliceOffices: policeOffices,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );

  await writeFile(
    path.join(outputDir, "centroids.json"),
    JSON.stringify({ ...provenance, districtCentroids: centroids }, null, 2) + "\n",
    "utf8",
  );

  console.log(
    `Wrote ${listings.length} providers, ${emergencyNumbers.length} emergency numbers, ` +
      `${Object.keys(centroids).length} district centroids to ${path.relative(repoRoot, outputDir)}`,
  );
}

main().catch((error) => {
  console.error(`dataset:build failed — ${error.message}`);
  process.exit(1);
});

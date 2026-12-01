import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  datasetMeta,
  emergencyNumbers,
  getProvider,
  getStats,
  listProviders,
  nationalAmbulanceNumber,
  nearestDistricts,
  providers,
  searchProviders,
} from "../src/repository.js";

describe("loaded dataset", () => {
  it("loads every provider with a unique id", () => {
    assert.ok(providers.length >= 100, `only ${providers.length} providers loaded`);
    assert.equal(new Set(providers.map((entry) => entry.id)).size, providers.length);
    assert.ok(datasetMeta.generatedAt.length > 0);
  });

  it("carries the national dispatch number and the short codes", () => {
    assert.equal(nationalAmbulanceNumber, "102");
    assert.ok(emergencyNumbers.length >= 5);
  });
});

describe("listProviders", () => {
  it("paginates without losing the total", () => {
    const page = listProviders({ province: "Bagmati", limit: 5, offset: 0 });
    assert.equal(page.items.length, 5);
    assert.ok(page.total > 5);
    assert.equal(page.limit, 5);
    assert.equal(page.offset, 0);
  });

  it("returns an empty page for an unknown district", () => {
    const page = listProviders({ district: "Atlantis", limit: 10, offset: 0 });
    assert.equal(page.total, 0);
    assert.deepEqual(page.items, []);
  });
});

describe("getProvider", () => {
  it("finds a known listing and misses an unknown one", () => {
    assert.equal(getProvider("nas-kathmandu")?.name, "Nepal Ambulance Service");
    assert.equal(getProvider("no-such-id"), undefined);
  });
});

describe("searchProviders", () => {
  it("ranks a name match first", () => {
    const page = searchProviders({ query: "patan", limit: 10, offset: 0 });
    assert.ok(page.total >= 1);
    assert.match(page.items[0]?.name ?? "", /Patan/i);
  });

  it("matches on a phone number", () => {
    const page = searchProviders({ query: "102", limit: 10, offset: 0 });
    assert.ok(page.total >= 1);
  });

  it("returns nothing for a blank term", () => {
    assert.equal(searchProviders({ query: "   ", limit: 10, offset: 0 }).total, 0);
  });
});

describe("nearestDistricts", () => {
  it("puts Kathmandu first for a Kathmandu position", () => {
    const ranked = nearestDistricts({ latitude: 27.7172, longitude: 85.324 }, 3);
    assert.equal(ranked[0]?.district, "Kathmandu");
    assert.ok((ranked[0]?.distanceKm ?? 99) < 5);
  });
});

describe("getStats", () => {
  it("adds up to the loaded provider count", () => {
    const stats = getStats();
    assert.equal(stats.providers, providers.length);
    assert.equal(stats.provinces, 7);
    const summed = stats.byProvince.reduce((total, entry) => total + entry.count, 0);
    assert.equal(summed, stats.providers);
  });
});

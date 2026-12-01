import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { haversineKm, roundKm } from "../src/domain/distance.js";
import {
  cleanText,
  coarsenPosition,
  dialableNumber,
  isSafeUrl,
  isValidPhone,
  isValidPosition,
} from "../src/domain/validators.js";
import { AMB_LEVELS, LEVEL_LABEL, PROVINCES } from "../src/domain/types.js";

describe("dialableNumber", () => {
  it("strips formatting but keeps a leading plus", () => {
    assert.equal(dialableNumber("01-4427833"), "014427833");
    assert.equal(dialableNumber("+977 98-1234-5678"), "+9779812345678");
  });
});

describe("isValidPhone", () => {
  it("accepts the short codes the directory publishes", () => {
    for (const number of ["100", "101", "102", "103", "1130", "1234"]) {
      assert.equal(isValidPhone(number), true, number);
    }
  });

  it("accepts an international number written with a plus", () => {
    assert.equal(isValidPhone("+9779812345678"), true);
  });

  it("rejects a term that is too short or not a number", () => {
    assert.equal(isValidPhone("12"), false);
    assert.equal(isValidPhone("call me"), false);
  });
});

describe("cleanText", () => {
  it("collapses whitespace, drops control characters and trims", () => {
    assert.equal(cleanText("  patan   hospital \n"), "patan hospital");
    assert.equal(cleanText("a\u0000b"), "ab");
  });

  it("caps the length", () => {
    assert.equal(cleanText("x".repeat(50), 10).length, 10);
  });
});

describe("isSafeUrl", () => {
  it("allows http, https and tel", () => {
    assert.equal(isSafeUrl("https://nrcs.org/our-presence/"), true);
    assert.equal(isSafeUrl("tel:102"), true);
  });

  it("rejects other schemes and credential tricks", () => {
    assert.equal(isSafeUrl("javascript:alert(1)"), false);
    assert.equal(isSafeUrl("data:text/html,hi"), false);
    assert.equal(isSafeUrl("https://trusted.com@evil.example/x"), false);
    assert.equal(isSafeUrl("https://nrcs"), false);
  });
});

describe("isValidPosition and coarsenPosition", () => {
  it("accepts real coordinates and rejects impossible ones", () => {
    assert.equal(isValidPosition({ latitude: 27.7, longitude: 85.3 }), true);
    assert.equal(isValidPosition({ latitude: 99, longitude: 85.3 }), false);
    assert.equal(isValidPosition(null), false);
  });

  it("drops a position to roughly 11 m of precision", () => {
    assert.deepEqual(coarsenPosition({ latitude: 27.712345, longitude: 85.312345 }), {
      latitude: 27.7123,
      longitude: 85.3123,
    });
  });
});

describe("haversineKm", () => {
  it("is zero for the same point", () => {
    assert.equal(haversineKm({ latitude: 27.7, longitude: 85.3 }, { lat: 27.7, lng: 85.3 }), 0);
  });

  it("agrees with a known distance within tolerance", () => {
    // Kathmandu to Pokhara is about 145 km as the crow flies.
    const km = haversineKm({ latitude: 27.7172, longitude: 85.324 }, { lat: 28.2096, lng: 83.9856 });
    assert.ok(km > 130 && km < 160, `expected ~145 km, got ${km}`);
  });
});

describe("roundKm", () => {
  it("rounds to one decimal place", () => {
    assert.equal(roundKm(12.34), 12.3);
    assert.equal(roundKm(12.36), 12.4);
  });
});

describe("domain constants", () => {
  it("lists Nepal's seven provinces", () => {
    assert.equal(PROVINCES.length, 7);
    assert.ok(PROVINCES.includes("Bagmati"));
  });

  it("labels every administrative level", () => {
    for (const level of AMB_LEVELS) {
      assert.equal(typeof LEVEL_LABEL[level], "string");
    }
  });
});

import { describe, expect, it } from "vitest";
import { generateSeed, getTodayDate } from "./challengeHelpers.js";

describe("getTodayDate", () => {
  it("returns the date in UTC as YYYY-MM-DD", () => {
    expect(getTodayDate(new Date("2026-12-11T09:30:00Z"))).toBe("2026-12-11");
  });

  it("is still the same day one second before midnight UTC", () => {
    expect(getTodayDate(new Date("2026-12-11T23:59:59Z"))).toBe("2026-12-11");
  });

  it("is the next day one second after midnight UTC", () => {
    expect(getTodayDate(new Date("2026-12-12T00:00:01Z"))).toBe("2026-12-12");
  });

  it("uses UTC, not the time zone of the date", () => {
    // 23:30 on the 11th in New York (UTC-5) is already 04:30 on the 12th in UTC
    expect(getTodayDate(new Date("2026-12-11T23:30:00-05:00"))).toBe("2026-12-12");
  });

  it("uses the current day when no date is given", () => {
    expect(getTodayDate()).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe("generateSeed", () => {
  it("returns whole numbers that fit into 32 bits", () => {
    for (let i = 0; i < 1000; i++) {
      const seed = generateSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(2 ** 32 - 1);
    }
  });

  it("does not always return the same number", () => {
    const seeds = new Set(Array.from({ length: 20 }, () => generateSeed()));
    expect(seeds.size).toBeGreaterThan(1);
  });
});

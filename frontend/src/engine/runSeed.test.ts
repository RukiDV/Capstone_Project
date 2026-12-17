import { afterEach, describe, expect, it, vi } from "vitest";
import { createRunSeed } from "./runSeed";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createRunSeed", () => {
  it("returns a whole number that createRandom understands (0 to 4294967295)", () => {
    for (let i = 0; i < 100; i++) {
      const seed = createRunSeed();

      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(4294967295);
    }
  });

  it("gives different seeds on different calls", () => {
    const seeds = new Set(Array.from({ length: 50 }, () => createRunSeed()));

    // 50 random 32 bit numbers: the chance that all are the same is practically zero
    expect(seeds.size).toBeGreaterThan(1);
  });

  it("takes the number from the random source of the browser", () => {
    vi.spyOn(crypto, "getRandomValues").mockImplementation(<T extends ArrayBufferView | null>(array: T): T => {
      (array as unknown as Uint32Array)[0] = 123456;
      return array;
    });

    expect(createRunSeed()).toBe(123456);
  });
});

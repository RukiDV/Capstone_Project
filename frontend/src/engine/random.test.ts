import { describe, it, expect } from "vitest";
import { createRandom } from "./random";

// Helper: draws `count` numbers from a generator and returns them as an array.
function take(random: () => number, count: number): number[] {
  return Array.from({ length: count }, () => random());
}

describe("createRandom", () => {
  it("gives the same sequence for the same seed", () => {
    const first = take(createRandom(42), 20);
    const second = take(createRandom(42), 20);

    expect(first).toEqual(second);
  });

  it("gives different sequences for different seeds", () => {
    const first = take(createRandom(1), 20);
    const second = take(createRandom(2), 20);

    expect(first).not.toEqual(second);
  });

  it("only returns numbers from 0 up to (but not including) 1", () => {
    const numbers = take(createRandom(123), 1000);

    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it("does not repeat the same number again and again", () => {
    const numbers = take(createRandom(7), 100);

    // A working generator gives (almost) 100 different values
    expect(new Set(numbers).size).toBeGreaterThan(90);
  });

  it("keeps generators with the same seed independent of each other", () => {
    const a = createRandom(99);
    const b = createRandom(99);

    // Use up some numbers of `a` only
    take(a, 5);

    // `b` must still start at the beginning of the sequence
    expect(take(b, 5)).toEqual(take(createRandom(99), 5));
  });
});

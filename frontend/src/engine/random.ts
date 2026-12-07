// Seeded random number generator (mulberry32).
// The same seed always gives the same sequence, so the daily challenge is
// identical for every player.

export function createRandom(seed: number): () => number {
  let a: number = seed >>> 0;

  return function (): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t: number = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
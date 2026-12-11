import { randomInt } from "node:crypto";

// Today's date in UTC as "YYYY-MM-DD".
// UTC, so players in every time zone get the same day.
// `now` can be passed in so a test can use a fixed moment.
export function getTodayDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

// A random whole number between 0 and 2^32 - 1, the range the seeded
// random generator accepts. randomInt never returns the upper limit itself.
export function generateSeed(): number {
  return randomInt(0, 2 ** 32);
}

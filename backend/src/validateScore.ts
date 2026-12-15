import { SCORE_MODES } from "./models/Score.js";
import type { ScoreMode } from "./models/Score.js";

// What a valid request gives us. Only these three fields are ever used:
// the player is not here on purpose, it comes from the session.
export interface ScoreInput {
  score: number;
  mode: ScoreMode;
  date?: string; // only for daily runs
}

// Either the cleaned data, or the message for the 400 answer
export type ValidationResult =
  | { ok: true; data: ScoreInput }
  | { ok: false; error: string };

// Type guard: after this check TypeScript knows the value is "daily" or "free"
export function isScoreMode(value: unknown): value is ScoreMode {
  return SCORE_MODES.some((mode) => mode === value);
}

// Checks the body of POST /scores. Never trusts the client.
// `today` is passed in (the UTC date as YYYY-MM-DD), so the function stays pure
// and a test can use any day.
export function validateScoreInput(body: unknown, today: string): ValidationResult {
  // A body that is not an object (or missing) is handled like an empty one
  const input: Record<string, unknown> =
    typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  // Number.isInteger is false for text, null, undefined, NaN, Infinity and 1.5.
  // The text "10" is refused too: the client has to send a real number.
  const { score, mode, date } = input;
  if (typeof score !== "number" || !Number.isInteger(score) || score <= 0) {
    return { ok: false, error: "Score must be a positive number" };
  }

  if (!isScoreMode(mode)) {
    return { ok: false, error: "Mode must be daily or free" };
  }

  // Free play has no date, anything the client sends there is dropped
  if (mode === "free") {
    return { ok: true, data: { score, mode } };
  }

  // A daily run counts for one day: it has to be today's challenge
  if (date !== today) {
    return { ok: false, error: "Date must be today's challenge date (YYYY-MM-DD)" };
  }
  return { ok: true, data: { score, mode, date } };
}

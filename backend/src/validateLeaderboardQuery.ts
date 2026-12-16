import { isScoreMode } from "./validateScore.js";
import type { ScoreMode } from "./models/Score.js";

export interface LeaderboardInput {
  mode: ScoreMode;
  date?: string;
  limit: number;
}

export type LeaderboardValidation =
  | { ok: true, data: LeaderboardInput} 
  | { ok: false, error: string };

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export function validateLeaderboardQuery(query: unknown) : LeaderboardValidation {
  const input: Record<string, unknown> =
  typeof query === "object" && query !== null ? (query as Record<string, unknown>) : {};
  
  const {mode, date} = input;
  
  if (!isScoreMode(mode)) {
    return { ok: false, error: "Mode must be daily or free" };
  }
    
  if (mode === "daily" && !(typeof date === "string" && DATE_FORMAT.test(date))) {
    return { ok: false, error: "Date must be in the format YYYY-MM-DD" };
  }

  let limit = 20;
  if (input.limit !== undefined) {
    limit = typeof input.limit === "string" ? Number(input.limit) : Number.NaN;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return { ok: false, error: "Limit must be a whole number between 1 and 100" };
    }
  }
  return {
    ok: true,
    data: { mode, date: mode === "daily" ? (date as string) : undefined, limit },
  };
}
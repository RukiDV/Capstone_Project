import type { ScoreMode } from "./api/scores";

// The numbers the server sends back after a score was saved (see SubmitResult in api/scores.ts)
export interface RunResult {
  score: number; // the score of this run
  previousBest: number | null; // the best score before this run, null on the first run
  pointsToNextRank: number | null; // null when the player is already first
}

// The daily board is "today", the free play board has no day
export const RANK_SCOPE: Record<ScoreMode, string> = { daily: "today", free: "all-time" };

export interface ResultMessages {
  best: string; // how this run compares with the personal best
  nextRank: string; // "40 to next rank", or that the player is first
}

// "1 point", "60 points"; naming
function points(amount: number): string {
  return amount === 1 ? "1 point" : `${amount} points`;
}

export function getResultMessages({ score, previousBest, pointsToNextRank }: RunResult): ResultMessages {
  return {
    best: describeBest(score, previousBest),
    nextRank: pointsToNextRank === null ? "You are first!" : `${pointsToNextRank} to next rank`,
  };
}

// The first run on a board is always a personal best, there is nothing to compare with
export function isNewPersonalBest(score: number, previousBest: number | null): boolean {
  return previousBest === null || score > previousBest;
}

function describeBest(score: number, previousBest: number | null): string {
  if (previousBest === null) return "New personal best!";
  if (isNewPersonalBest(score, previousBest)) return `New personal best! +${score - previousBest}`;
  if (score === previousBest) return "Same as your personal best";
  return `${points(previousBest - score)} from your best`;
}

import type { ScoreRequest } from "./api/scores";

// A score that could not be saved because nobody was logged in. It waits here while the
// player is away at GitHub (the page is loaded again afterwards, so React state is gone).
// sessionStorage lives as long as the browser tab: a score does not wait for weeks.
const STORAGE_KEY = "pixelvault.pendingScore";

// Only one score waits (the latest run). A newer run replaces the older one.
export function savePendingScore(request: ScoreRequest): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(request));
  } catch {
    // Storage is blocked or full: the score is lost, but the game must not break because of it
  }
}

// Reads the waiting score AND removes it in the same step. A score can only be sent once,
// even if two effects (React StrictMode runs effects twice in development) ask for it.
export function takePendingScore(): ScoreRequest | null {
  let stored: string | null;
  try {
    stored = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (stored === null) return null;

  try {
    return toScoreRequest(JSON.parse(stored));
  } catch {
    return null; // not JSON
  }
}

// Anybody can edit what is in the browser storage, so it is checked like an answer of a server
function toScoreRequest(value: unknown): ScoreRequest | null {
  if (typeof value !== "object" || value === null) return null;
  const { score, mode, date } = value as Record<string, unknown>;

  if (typeof score !== "number" || !Number.isInteger(score) || score <= 0) return null;
  if (mode === "free") return { score, mode };
  if (mode === "daily" && typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { score, mode, date };
  }
  return null;
}

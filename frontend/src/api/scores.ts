export type ScoreMode = "free" | "daily";

// What we send to POST /api/scores. The player is not here on purpose:
// the server takes the player from the session cookie.
export interface ScoreRequest {
  score: number;
  mode: ScoreMode;
  date?: string; // only for daily runs
}

// The three things that can happen, so the screen can show a message for each
export type SubmitResult =
  | {
      status: "saved";
      rank: number;
      personalBest: number;
      previousBest: number | null; // the best score before this run, null on the first run
      pointsToNextRank: number | null; // null when the player is already first
    }
  | { status: "not-logged-in" }
  | { status: "failed" };

// A whole number, or null. null is a real answer here (no earlier run, or already first),
// while a missing field (undefined) is a broken answer.
function isWholeNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isInteger(value));
}

export async function submitScore(request: ScoreRequest): Promise<SubmitResult> {
  try {
    const response = await fetch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    // The server answers 401 when nobody is logged in: that is not an error, the score is just not saved
    if (response.status === 401) return { status: "not-logged-in" };
    if (!response.ok) return { status: "failed" };

    const body: { rank?: unknown; personalBest?: unknown; previousBest?: unknown; pointsToNextRank?: unknown } =
      await response.json();
    // Do not trust the shape of the answer
    if (
      typeof body.rank !== "number" ||
      typeof body.personalBest !== "number" ||
      !isWholeNumberOrNull(body.previousBest) ||
      !isWholeNumberOrNull(body.pointsToNextRank)
    ) {
      return { status: "failed" };
    }
    return {
      status: "saved",
      rank: body.rank,
      personalBest: body.personalBest,
      previousBest: body.previousBest,
      pointsToNextRank: body.pointsToNextRank,
    };
  } catch {
    // The server cannot be reached (or the answer was not JSON)
    return { status: "failed" };
  }
}

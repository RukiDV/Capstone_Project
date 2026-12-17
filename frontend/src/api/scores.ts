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
  | { status: "saved"; rank: number; personalBest: number }
  | { status: "not-logged-in" }
  | { status: "failed" };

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

    const body: { rank?: unknown; personalBest?: unknown } = await response.json();
    // Do not trust the shape of the answer
    if (typeof body.rank !== "number" || typeof body.personalBest !== "number") {
      return { status: "failed" };
    }
    return { status: "saved", rank: body.rank, personalBest: body.personalBest };
  } catch {
    // The server cannot be reached (or the answer was not JSON)
    return { status: "failed" };
  }
}

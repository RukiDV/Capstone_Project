import { useEffect, useState } from "react";

// One row of a board, as the server sends it (GET /api/leaderboard)
export interface LeaderboardEntry {
  rank: number;
  score: number;
  displayName: string;
  avatarUrl: string | null;
  isMe: boolean; // true for the logged-in player's own row
}

// Which board: all-time free play, or the daily board of one day
export type LeaderboardQuery = { mode: "free" } | { mode: "daily"; date: string };

// An empty board is not an error: it is "ready" with an empty list
export type LeaderboardState =
  | { status: "loading" }
  | { status: "ready"; entries: LeaderboardEntry[] }
  | { status: "error" };

// A server that hangs must not leave the player on "Loading..." forever
const LEADERBOARD_TIMEOUT_MS = 10_000;

// Checks one row from outside and gives back a clean entry, or nothing if the row is broken
function toEntry(value: unknown): LeaderboardEntry | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const row = value as Record<string, unknown>;
  if (
    typeof row.rank !== "number" ||
    typeof row.score !== "number" ||
    typeof row.displayName !== "string" ||
    typeof row.isMe !== "boolean"
  ) {
    return undefined;
  }
  // A player without an avatar has no avatarUrl: that is allowed
  const avatarUrl = typeof row.avatarUrl === "string" ? row.avatarUrl : null;
  return { rank: row.rank, score: row.score, displayName: row.displayName, avatarUrl, isMe: row.isMe };
}

// Loads one board when the component appears. For another board use another component
// (or a `key`), the hook loads once per component.
export function useLeaderboard(query: LeaderboardQuery): LeaderboardState {
  const [state, setState] = useState<LeaderboardState>({ status: "loading" });
  const date = query.mode === "daily" ? query.date : undefined;
  const mode = query.mode;

  useEffect(() => {
    let cancelled = false;

    async function loadLeaderboard() {
      try {
        // URLSearchParams writes the question mark part and escapes special characters
        const params = new URLSearchParams({ mode });
        if (date) params.set("date", date);
        const response = await fetch(`/api/leaderboard?${params}`, {
          signal: AbortSignal.timeout(LEADERBOARD_TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`Status ${response.status}`);

        const body: { entries?: unknown } = await response.json();
        if (!Array.isArray(body.entries)) throw new Error("Answer has no list of entries");
        // Every row has to be good. One broken row means we do not trust the answer.
        const entries = body.entries.map(toEntry);
        if (entries.some((entry) => entry === undefined)) throw new Error("Broken entry");

        if (!cancelled) setState({ status: "ready", entries: entries as LeaderboardEntry[] });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }

    void loadLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [mode, date]);

  return state;
}

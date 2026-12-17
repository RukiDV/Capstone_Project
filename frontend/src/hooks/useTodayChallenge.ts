import { useEffect, useState } from "react";
import { parseModifiers } from "../engine/modifiers";
import type { Modifier } from "../engine/modifiers";

// Shown by the lobby and by the daily page, so the text exists in one place
export const CHALLENGE_ERROR_MESSAGE = "Today's challenge is not available right now. Try free play instead.";

// A server that hangs must not leave the player on "Loading..." forever
const CHALLENGE_TIMEOUT_MS = 10_000;

// Exactly one of these three is true at any time, so the page cannot show "ready" and "error" together
export type TodayChallenge =
  | { status: "loading" }
  | { status: "ready"; date: string; seed: number; modifiers: Modifier[] }
  | { status: "error" };

// Only the loaded state: this is what the game page needs to start a daily run
export type ReadyChallenge = Extract<TodayChallenge, { status: "ready" }>;

export function useTodayChallenge(): TodayChallenge {
  const [challenge, setChallenge] = useState<TodayChallenge>({ status: "loading" });

  useEffect(() => {
    // Set to true when the page is left, so a late answer does not touch a page that is gone
    let cancelled = false;

    async function loadChallenge() {
      try {
        // After the timeout the request is cancelled and fetch throws, which ends up in the catch below
        const response = await fetch("/api/challenge/today", { signal: AbortSignal.timeout(CHALLENGE_TIMEOUT_MS) });
        // fetch only throws when the server cannot be reached. A 500 still "works", so check ok.
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const body: { date?: unknown; seed?: unknown; modifiers?: unknown } = await response.json();
        // Do not trust the shape of the answer: without these three there is nothing to play
        // The seed has to be a whole number (the server only creates those). typeof tells TypeScript the type.
        if (
          typeof body.date !== "string" ||
          typeof body.seed !== "number" ||
          !Number.isInteger(body.seed) ||
          !Array.isArray(body.modifiers)
        ) {
          throw new Error("Unexpected answer");
        }
        // The server sends plain texts. Keep only the texts and then only the known modifiers.
        const names = body.modifiers.filter((name): name is string => typeof name === "string");
        if (!cancelled) {
          setChallenge({ status: "ready", date: body.date, seed: body.seed, modifiers: parseModifiers(names) });
        }
      } catch {
        if (!cancelled) setChallenge({ status: "error" });
      }
    }

    void loadChallenge();

    return () => {
      cancelled = true;
    };
  }, []);

  return challenge;
}

import { useEffect, useState } from "react";

// Exactly one of these three is true at any time, so the page cannot show "ready" and "error" together
export type TodayChallenge =
  | { status: "loading" }
  | { status: "ready"; date: string }
  | { status: "error" };

export function useTodayChallenge(): TodayChallenge {
  const [challenge, setChallenge] = useState<TodayChallenge>({ status: "loading" });

  useEffect(() => {
    // Set to true when the page is left, so a late answer does not touch a page that is gone
    let cancelled = false;

    async function loadChallenge() {
      try {
        const response = await fetch("/api/challenge/today");
        // fetch only throws when the server cannot be reached. A 500 still "works", so check ok.
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const body: { date?: unknown } = await response.json();
        // Do not trust the shape of the answer: without a date there is nothing to show
        if (typeof body.date !== "string") throw new Error("Answer has no date");
        if (!cancelled) setChallenge({ status: "ready", date: body.date });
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

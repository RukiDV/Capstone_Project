import { useId } from "react";
import type { LeaderboardState } from "../hooks/useLeaderboard";
import { LeaderboardTable } from "./LeaderboardTable";
import "./LeaderboardBoard.css";

interface LeaderboardBoardProps {
  readonly title: string;
  readonly state: LeaderboardState;
}

// One board with its heading. It only shows what the state says (loading, error, empty or the table),
// the loading of the data is done by the page.
export function LeaderboardBoard({ title, state }: LeaderboardBoardProps) {
  // A unique id that connects the heading with the section (the section is named after its heading)
  const headingId = useId();

  return (
    <section className="leaderboard-board" aria-labelledby={headingId}>
      <h3 id={headingId} className="leaderboard-board-title">
        {title}
      </h3>

      {state.status === "loading" && (
        <output className="leaderboard-state leaderboard-state--loading">
          <span className="leaderboard-blocks" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </span>
          Loading...
        </output>
      )}

      {state.status === "error" && (
        <div className="leaderboard-state leaderboard-state--error" role="alert">
          <span className="leaderboard-symbol" aria-hidden="true">!</span>
          Sorry, we couldn't load the leaderboard. Please try again later.
        </div>
      )}

      {state.status === "ready" && state.entries.length === 0 && (
        <div className="leaderboard-state leaderboard-state--empty">
          <span className="leaderboard-symbol" aria-hidden="true">0</span>
          No scores yet. Be the first!
        </div>
      )}

      {state.status === "ready" && state.entries.length > 0 && (
        <LeaderboardTable label={title} entries={state.entries} />
      )}
    </section>
  );
}

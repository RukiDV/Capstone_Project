import { Link } from "react-router";
import type { ScoreMode, SubmitResult } from "../api/scores";
import { playClickSound } from "../audio/sounds";
import { formatScore } from "../formatScore";
import { getResultMessages, RANK_SCOPE } from "../resultMessages";
import "./GameOverScreen.css";

// What the screen shows about saving the score.
// "idle" = nothing was sent (a run without points, or a mode that does not send yet).
export type SaveState = { status: "idle" } | { status: "saving" } | SubmitResult;

interface GameOverScreenProps {
  readonly score: number;
  readonly mode: ScoreMode;
  readonly saveState: SaveState;
  readonly onRetry: () => void; // "Play again": a new run
  readonly onRetrySave: () => void; // "Retry saving": the same score is sent again
}

export function GameOverScreen({ score, mode, saveState, onRetry, onRetrySave }: GameOverScreenProps) {
  return (
    <dialog className="game-over" open aria-label="Game over">
      <h2>Game over</h2>
      <p className="game-over-score">
        Score <strong>{formatScore(score)}</strong>
      </p>
      {saveState.status === "saving" && <output className="game-over-note">Saving your score...</output>}
      {saveState.status === "saved" && <SavedResult mode={mode} score={score} result={saveState} />}
      {saveState.status === "not-logged-in" && (
        <>
          <output className="game-over-note">Log in to save your score.</output>
          {/* A normal link, not a router Link: the browser has to leave our page and go to GitHub.
              The score waits in the browser (pendingScore.ts) and is sent after the login. */}
          <a className="game-over-link" href="/api/auth/github">
            Log in with GitHub
          </a>
        </>
      )}
      {saveState.status === "failed" && (
        <>
          <p className="game-over-note game-over-error" role="alert">
            Your score could not be saved. Please try again.
          </p>
          <button className="game-over-retry-save" onClick={onRetrySave}>
            Retry saving
          </button>
        </>
      )}
      <div className="game-over-buttons">
        <button onClick={onRetry} autoFocus>
          Play again
        </button>
        <Link className="game-over-link" to="/" onClick={playClickSound}>
          Menu
        </Link>
        <Link className="game-over-link" to="/leaderboards" onClick={playClickSound}>
          Leaderboard
        </Link>
      </div>
    </dialog>
  );
}

interface SavedResultProps {
  readonly mode: ScoreMode;
  readonly score: number;
  readonly result: Extract<SubmitResult, { status: "saved" }>;
}

// The two lines of a saved score: the comparison with the best, and the rank
function SavedResult({ mode, score, result }: SavedResultProps) {
  const messages = getResultMessages({
    score,
    previousBest: result.previousBest,
    pointsToNextRank: result.pointsToNextRank,
  });

  return (
    <output className="game-over-note">
      <span className="game-over-line">{`Personal best: ${result.personalBest} - ${messages.best}`}</span>
      <span className="game-over-line game-over-rank">
        {`Rank #${result.rank} ${RANK_SCOPE[mode]} - ${messages.nextRank}`}
      </span>
    </output>
  );
}

import type { SubmitResult } from "../api/scores";
import "./GameOverScreen.css";

// What the screen shows about saving the score.
// "idle" = nothing was sent (a run without points, or a mode that does not send yet).
export type SaveState = { status: "idle" } | { status: "saving" } | SubmitResult;

interface GameOverScreenProps {
  readonly score: number;
  readonly saveState: SaveState;
  readonly onRetry: () => void;
}

export function GameOverScreen({score, saveState, onRetry}: GameOverScreenProps) {
  return (
    <dialog className="game-over" open aria-label="Game over">
      <h2>Game over</h2>
      <p className="game-over-score">
        Score: <strong>{score}</strong>
      </p>
      {saveState.status === "saving" && <output className="game-over-note">Saving your score...</output>}
      {saveState.status === "saved" && (
        <output className="game-over-note">
          Rank: <strong>#{saveState.rank}</strong> · Personal best: <strong>{saveState.personalBest}</strong>
        </output>
      )}
      {saveState.status === "not-logged-in" && (
        <output className="game-over-note">Log in to save your score.</output>
      )}
      {saveState.status === "failed" && (
        <p className="game-over-note game-over-error" role="alert">
          Your score could not be saved. Please try again.
        </p>
      )}
      <button onClick={onRetry} autoFocus>
        Play again
      </button>
    </dialog>
  );
}

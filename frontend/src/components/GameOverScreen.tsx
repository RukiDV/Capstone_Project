import "./GameOverScreen.css";

interface GameOverScreenProps {
  score: number;
  onRetry: () => void;
}

export function GameOverScreen({score, onRetry}: GameOverScreenProps) {
  return (
    <div className="game-over" role="dialog" aria-label="Game over">
      <h2>Game over</h2>
      <p className="game-over-score">
        Score: <strong>{score}</strong>
      </p>
      <button onClick={onRetry} autoFocus>
        Play again
      </button>
    </div>
  );
}
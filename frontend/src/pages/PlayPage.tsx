import { useEffect, useRef, useState } from "react";
import { PixelViper } from "../games/pixelViper/pixelViper";
import { BackToLobbyLink } from "../components/BackToLobbyLink";
import { GameOverScreen } from "../components/GameOverScreen";
import "./PlayPage.css";

type Status = "idle" | "running" | "over";
type PlayMode = "free" | "daily";

// Record<PlayMode, string> forces a label for every mode: a new mode without a label does not compile
const MODE_LABELS: Record<PlayMode, string> = {
  free: "Free play",
  daily: "Daily challenge",
};

export function PlayPage({ mode }: { mode: PlayMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [game] = useState(() => new PixelViper());
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<Status>("idle");

  // When this component disappears, make sure the game is stopped.
  useEffect(() => {
    return () => game.stop();
  }, [game]);

  function handleStart() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setScore(0); // a new run starts at 0, not at the last score
    setStatus("running");
    game.start({
      canvas,
      seed: 42,
      modifiers: [],
      onScore: setScore,
      onGameOver: (finalScore) => {
        setScore(finalScore);
        setStatus("over");
      },
    });
  }

  function handleStop() {
    game.stop();
    setStatus("idle");
  }

  return (
    <section>
      <BackToLobbyLink />
      <p className="mode-label">{MODE_LABELS[mode]}</p>
      <p>Score: {score}</p>
      <p className="status">
        {status === "idle" && "Press start"}
        {status === "running" && "Running..."}
      </p>
      <div className="game-area">
        <canvas ref={canvasRef} width={1000} height={1000} />
        {status === "over" && <GameOverScreen score={score} onRetry={handleStart} />}
      </div>
      <button onClick={handleStart} disabled={status === "running"}>Start</button>
      <button onClick={handleStop} disabled={status !== "running"}>Stop</button>
    </section>
  );
}

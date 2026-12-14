import { useEffect, useRef, useState } from "react";
import { PixelViper } from "./games/pixelViper/pixelViper";
import { GameOverScreen } from "./components/GameOverScreen";
import { AuthBar } from "./components/AuthBar";
import "./App.css";

type Status = "idle" | "running" | "over";

function App() {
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
    <main>
      <h1>PixelVault</h1>
      <AuthBar/>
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
    </main>
  );
}

export default App;
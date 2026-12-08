import { useEffect, useRef, useState } from "react";
import { DemoGame } from "./engine/demoGame";
import { PixelViper } from "./games/pixelViper/pixelViper";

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
      <h1>Game wrapper test</h1>
      <canvas ref={canvasRef} width={520} height={520} />
      <p>Score: {score}</p>
      <p>
        {status === "idle" && "Press start"}
        {status === "running" && "Running..."}
        {status === "over" && "Game over!"}
      </p>
      <button onClick={handleStart} disabled={status === "running"}>Start</button>
      <button onClick={handleStop} disabled={status !== "running"}>Stop</button>
    </main>
  );
}

export default App;
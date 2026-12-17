import { useEffect, useRef, useState } from "react";
import { submitScore } from "../api/scores";
import type { ScoreMode } from "../api/scores";
import { createRunSeed } from "../engine/runSeed";
import { PixelViper } from "../games/pixelViper/pixelViper";
import { BackToLobbyLink } from "../components/BackToLobbyLink";
import { GameOverScreen } from "../components/GameOverScreen";
import type { SaveState } from "../components/GameOverScreen";
import "./PlayPage.css";

type Status = "idle" | "running" | "over";
type PlayMode = ScoreMode; // the game pages and the server know the same two modes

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
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  // Counts the runs. A late answer of an old run must not overwrite the screen of a newer run.
  const runCount = useRef(0);

  // When this component disappears, make sure the game is stopped.
  useEffect(() => {
    return () => game.stop();
  }, [game]);

  async function saveScore(finalScore: number, run: number) {
    // Only free play sends scores for now (the daily flow comes with #66).
    // The server refuses 0 points, and a run without points needs no leaderboard entry.
    if (mode !== "free" || finalScore <= 0) return;

    setSaveState({ status: "saving" });
    const result = await submitScore({ score: finalScore, mode });
    if (runCount.current === run) setSaveState(result);
  }

  function handleStart() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    runCount.current += 1;
    const run = runCount.current;
    setSaveState({ status: "idle" }); // the message of the last run is gone
    setScore(0); // a new run starts at 0, not at the last score
    setStatus("running");
    game.start({
      canvas,
      // Free play: a new board every run, also for "Play again". Daily keeps seed 42 until #66.
      seed: mode === "free" ? createRunSeed() : 42,
      modifiers: [],
      onScore: setScore,
      onGameOver: (finalScore) => {
        setScore(finalScore);
        setStatus("over");
        void saveScore(finalScore, run);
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
        {status === "over" && <GameOverScreen score={score} saveState={saveState} onRetry={handleStart} />}
      </div>
      <button onClick={handleStart} disabled={status === "running"}>Start</button>
      <button onClick={handleStop} disabled={status !== "running"}>Stop</button>
    </section>
  );
}

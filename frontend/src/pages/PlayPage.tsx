import { useEffect, useRef, useState } from "react";
import { submitScore } from "../api/scores";
import type { ScoreMode, ScoreRequest } from "../api/scores";
import { playNewBestSound } from "../audio/sounds";
import { formatScore } from "../formatScore";
import { createRunSeed } from "../engine/runSeed";
import { savePendingScore } from "../pendingScore";
import { isNewPersonalBest } from "../resultMessages";
import type { ReadyChallenge } from "../hooks/useTodayChallenge";
import { PixelViper } from "../games/pixelViper/pixelViper";
import { BackToLobbyLink } from "../components/BackToLobbyLink";
import { DPad } from "../components/DPad";
import { GameOverScreen } from "../components/GameOverScreen";
import type { SaveState } from "../components/GameOverScreen";
import "./PlayPage.css";

type Status = "idle" | "running" | "over";
type PlayMode = ScoreMode; // the game pages and the server know the same two modes

// A daily run cannot exist without its challenge: with this union the compiler enforces it
type PlayPageProps = { mode: "free" } | { mode: "daily"; challenge: ReadyChallenge };

// Record<PlayMode, string> forces a label for every mode: a new mode without a label does not compile
const MODE_LABELS: Record<PlayMode, string> = {
  free: "Free play",
  daily: "Daily challenge",
};

export function PlayPage(props: Readonly<PlayPageProps>) {
  const { mode } = props;
  // Only a daily run has a challenge (seed, modifiers and date from the server)
  const challenge = props.mode === "daily" ? props.challenge : undefined;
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
    // The server refuses 0 points, and a run without points needs no leaderboard entry.
    if (finalScore <= 0) return;

    setSaveState({ status: "saving" });
    // A daily score belongs to the day of its challenge, so the date goes with it
    const request: ScoreRequest = challenge
      ? { score: finalScore, mode: "daily", date: challenge.date }
      : { score: finalScore, mode: "free" };
    const result = await submitScore(request);
    // Nobody is logged in: the score waits in the browser and is sent after the login (PendingScoreNotice).
    // Also for a late answer of an older run: that score is not lost (a newer one may replace it later).
    if (result.status === "not-logged-in") savePendingScore(request);
    if (runCount.current !== run) return; // a newer run is on the screen, this answer is old
    setSaveState(result);
    if (result.status === "saved" && isNewPersonalBest(finalScore, result.previousBest)) playNewBestSound();
  }

  // "Retry saving": the same score of the same run is sent again, so the run is not lost
  function handleRetrySave() {
    void saveScore(score, runCount.current);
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
      // Daily: the seed of the challenge, so "Play again" is the same board. Free play: a new board every run.
      seed: challenge ? challenge.seed : createRunSeed(),
      modifiers: challenge ? challenge.modifiers : [],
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
      {/* Three parts in a grid (see PlayPage.css): the scoreboard, the board and the controls.
          On a narrow screen they are stacked, on a wide screen the board sits left and the other two on the right. */}
      <div className="play-layout">
        <div className="scoreboard">
          <div>
            <p className="mode-label">{MODE_LABELS[mode]}</p>
            {challenge && <p className="mode-date">{challenge.date}</p>}
          </div>
          <p className="scoreboard-score">{`Score ${formatScore(score)}`}</p>
        </div>
        <div className="game-area">
          <canvas ref={canvasRef} width={1000} height={1000} />
          {status === "over" && <GameOverScreen score={score} mode={mode} saveState={saveState} onRetry={handleStart} onRetrySave={handleRetrySave} />}
        </div>
        <div className="play-controls">
          <div className="play-buttons">
            <button className="play-button play-button--start" onClick={handleStart} disabled={status === "running"}>
              Start
            </button>
            <button className="play-button play-button--stop" onClick={handleStop} disabled={status !== "running"}>
              Stop
            </button>
          </div>
          {/* Only visible on touch screens (see DPad.css) */}
          <DPad onSteer={(direction) => game.steer(direction)} />
        </div>
      </div>
    </section>
  );
}

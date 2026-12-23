import type { Modifier } from "./modifiers";

/**
 * Game wrapper interface
 * ----------------------
 * Every game in PixelVault implements the `Game` interface below.
 * The lobby only talks to a game through this shape,
 * so it can start and stop any game without knowing which game it is.
 */


// The four directions a player can steer in (arrow keys, a swipe or the on-screen buttons)
export type Direction = "up" | "down" | "right" | "left";

export interface GameOptions {
  canvas: HTMLCanvasElement;                // the <canvas> the game draws on
  seed: number;                             // same seed = same run (makes the daily challenge fair)
  modifiers: Modifier[];                    // extra rules for this run, empty = normal run
  onScore: (score: number) => void;         // the game calls this when the score changes
  onGameOver: (finalScore: number) => void; // the game calls this once when the run ends
}

export interface Game {
  start(options: GameOptions): void;
  stop(): void;
  steer(direction: Direction): void;        // a steering input from outside the game, e.g. the on-screen buttons
}

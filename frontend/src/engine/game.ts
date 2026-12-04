/**
 * Game wrapper interface
 * ----------------------
 * Every game in PixelVault implements the `Game` interface below.
 * The lobby only talks to a game through this shape,
 * so it can start and stop any game without knowing which game it is.
 */

// A modifier is an extra rule that changes how a run plays,
// e.g. a daily twist or a curse from a friend.
export type Modifier = "turbo" | "mirror";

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
}
import type { Game, GameOptions } from "../../engine/game"
import { resolveModifiers } from "../../engine/modifiers";
import { createRandom } from "../../engine/random";
import type { SnakeState } from "./snakeCore";
import { STEP_MS, createSnakeGame, update } from "./snakeCore";
import { renderSnake } from "./snakeRenderer";

export class PixelViper implements Game {
  private state: SnakeState | null = null;  // the current game state, null when no game runs
  private frameId: number | null = null;    // id of the next frame, needed to cancel the loop
  private lastTime = 0;                     // time of the last frame in ms

  start(options: GameOptions): void {
    this.stop(); // never run two loops at once
    const context = options.canvas.getContext("2d");
    if (context === null) {
      return;
    }
    const random = createRandom(options.seed);
    const settings = resolveModifiers(options.modifiers);
    const stepMs = STEP_MS / settings.speedMultiplier; // A bigger speedMultiplier means a shorter time between moves
    this.state = createSnakeGame(random);
    
    const loop = (time: number): void => {
      if (this.state === null) {
        return;
      }
      // Cap the time so a paused tab does not make the snake jump far ahead
      const deltaMs = Math.min(time - this.lastTime, 100);
      this.lastTime = time;
      this.state = update(this.state, deltaMs, stepMs, random);
      renderSnake(context, this.state);
      this.frameId = requestAnimationFrame(loop);
    };
    this.lastTime = performance.now();
    this.frameId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.state = null;
  }
}
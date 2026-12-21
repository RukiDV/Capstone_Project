import type { Game, GameOptions } from "../../engine/game"
import { resolveModifiers } from "../../engine/modifiers";
import { createRandom } from "../../engine/random";
import type { Direction, SnakeState } from "./snakeCore";
import { STEP_MS, createSnakeGame, update, turn } from "./snakeCore";
import { renderSnake, EFFECT_MS } from "./snakeRenderer";
import type { ScoreEffect } from "./snakeRenderer";
import { initAudio, playEatSound, playGameOverSound, playStartSound } from "../../audio/sounds";

// Which keys steer the snake (arrow keys and WASD)
const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: "up",
  w: "up",
  ArrowDown: "down",
  s: "down",
  ArrowRight: "right",
  d: "right",
  ArrowLeft: "left",
  a: "left",
};

export class PixelViper implements Game {
  private state: SnakeState | null = null;  // the current game state, null when no game runs
  private frameId: number | null = null;    // id of the next frame, needed to cancel the loop
  private lastTime = 0;                     // time of the last frame in ms
  private effects: ScoreEffect[] = [];      // running score effects (rings where the snake ate)
  private mirror = false;                   // true when left and right are swapped (modifier "mirror")

  private handleKey = (event: KeyboardEvent): void => {
    if (this.state === null) {
      return;
    }
    let direction = KEY_TO_DIRECTION[event.key];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    if (this.mirror) {
      if (direction === "left") direction = "right";
      else if (direction === "right") direction = "left";
    }
    this.state = turn(this.state, direction);
  };

  start(options: GameOptions): void {
    this.stop(); // never run two loops at once
    const context = options.canvas.getContext("2d");
    if (context === null) {
      return;
    }
    initAudio();
    playStartSound();
    const random = createRandom(options.seed);
    const settings = resolveModifiers(options.modifiers);
    const stepMs = STEP_MS / settings.speedMultiplier; // A bigger speedMultiplier means a shorter time between moves
    
    this.state = createSnakeGame(random);
    this.effects = [];
    this.mirror = settings.mirrorControls;
    window.addEventListener("keydown", this.handleKey);
    
    const loop = (time: number): void => {
      if (this.state === null) {
        return;
      }
      // Cap the time so a paused tab does not make the snake jump far ahead
      const deltaMs = Math.min(time - this.lastTime, 100);
      this.lastTime = time;
      
      const previous = this.state;
      this.state = update(this.state, deltaMs, stepMs, random);

      // The score went up: remember where the eaten food was. It is in the OLD
      // state, the new state already has new food somewhere else.
      if (this.state.score !== previous.score && previous.food !== null) {
        this.effects.push({ cell: previous.food, startedAt: time });
      }
      // Drop the effects that are finished
      this.effects = this.effects.filter((effect) => time - effect.startedAt < EFFECT_MS);

      renderSnake(context, this.state, this.effects, time);
      
      if (this.state.score !== previous.score) {
        options.onScore(this.state.score);
        playEatSound();
      }
      if (this.state.gameOver) {
        options.onGameOver(this.state.score);
        playGameOverSound();
        return;
      }
      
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
    window.removeEventListener("keydown", this.handleKey);
    this.state = null;
  }
}
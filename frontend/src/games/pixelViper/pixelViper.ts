import type { Game, GameOptions } from "../../engine/game"
import { resolveModifiers } from "../../engine/modifiers";
import { createRandom } from "../../engine/random";
import type { Direction, SnakeState } from "./snakeCore";
import { STEP_MS, createSnakeGame, update, turn } from "./snakeCore";
import { renderSnake, EFFECT_MS } from "./snakeRenderer";
import { swipeToDirection } from "./swipe";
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

  private canvas: HTMLCanvasElement | null = null; // the canvas the swipe listeners sit on
  // The finger that steers (its id) and the point its movement is measured from, null when no finger is down
  private swipeStart: { pointerId: number; x: number; y: number } | null = null;

  // Keys, swipes and the on-screen buttons all steer here, so the mirror modifier works for all of them
  steer(wanted: Direction): void {
    if (this.state === null) {
      return;
    }
    let direction = wanted;
    if (this.mirror) {
      if (direction === "left") direction = "right";
      else if (direction === "right") direction = "left";
    }
    this.state = turn(this.state, direction);
  }

  private handleKey = (event: KeyboardEvent): void => {
    if (this.state === null) {
      return;
    }
    const direction = KEY_TO_DIRECTION[event.key];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    this.steer(direction);
  };

  // The first finger on the board steers. A second finger that touches down meanwhile is ignored,
  // otherwise it would take over the start point and the first finger would cause a wrong turn.
  private handlePointerDown = (event: PointerEvent): void => {
    if (this.swipeStart !== null) {
      return;
    }
    this.swipeStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };

  // The snake turns as soon as the finger has moved far enough, it does not wait for the finger to lift.
  // Then the finger's new start is the point where it is now, so one long wiggle can turn the snake several times.
  private handlePointerMove = (event: PointerEvent): void => {
    if (this.swipeStart === null || event.pointerId !== this.swipeStart.pointerId) {
      return;
    }
    const direction = swipeToDirection(event.clientX - this.swipeStart.x, event.clientY - this.swipeStart.y);
    if (direction === null) {
      return;
    }
    this.steer(direction);
    this.swipeStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };

  // Only the finger that steers can end the swipe, lifting the other one changes nothing
  private handlePointerEnd = (event: PointerEvent): void => {
    if (this.swipeStart?.pointerId === event.pointerId) {
      this.swipeStart = null;
    }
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
    this.canvas = options.canvas;
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerup", this.handlePointerEnd);
    this.canvas.addEventListener("pointercancel", this.handlePointerEnd);
    this.canvas.addEventListener("pointerleave", this.handlePointerEnd);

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
    if (this.canvas !== null) {
      this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
      this.canvas.removeEventListener("pointermove", this.handlePointerMove);
      this.canvas.removeEventListener("pointerup", this.handlePointerEnd);
      this.canvas.removeEventListener("pointercancel", this.handlePointerEnd);
      this.canvas.removeEventListener("pointerleave", this.handlePointerEnd);
      this.canvas = null;
    }
    this.swipeStart = null;
    this.state = null;
  }
}
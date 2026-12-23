import type { Game, GameOptions } from "./game";

// A run lasts 10 seconds.
const DURATION_MS = 10_000;

export class DemoGame implements Game {
  private score = 0;
  private timerId: number | null = null;
  private options: GameOptions | null = null;

  // Arrow function stored as a field, so we can add AND remove the same listener.
  private handleClick = (): void => {
    if (!this.options) return;
    this.score += 1;
    this.options.onScore(this.score);
    this.draw();
  };

  start(options: GameOptions): void {
    this.stop(); // clean up an earlier run, just in case
    this.options = options;
    this.score = 0;

    options.canvas.addEventListener("click", this.handleClick);
    this.draw();
    options.onScore(0);

    this.timerId = window.setTimeout(() => this.finish(), DURATION_MS);
  }

  stop(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.options?.canvas.removeEventListener("click", this.handleClick);
    this.options = null;
  }

  // The demo is played by clicking, it has nothing to steer
  steer(): void {}

  // The time is up: stop everything, then report the final score.
  private finish(): void {
    const options = this.options;
    const finalScore = this.score;
    this.stop();
    options?.onGameOver(finalScore);
  }

  private draw(): void {
    if (!this.options) return;
    const { canvas } = this.options;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#69db7c";
    ctx.font = "24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("CLICK!", canvas.width / 2, canvas.height / 2 - 10);
    ctx.fillText(`Score: ${this.score}`, canvas.width / 2, canvas.height / 2 + 30);
  }
}
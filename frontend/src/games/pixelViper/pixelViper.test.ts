// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameOptions } from "../../engine/game";
import { GRID_SIZE } from "./snakeCore";
import type { SnakeState } from "./snakeCore";
import { PixelViper } from "./pixelViper";
import { renderSnake } from "./snakeRenderer";
import { initAudio, playGameOverSound, playStartSound } from "../../audio/sounds";

// Drawing and sound need a real canvas and audio hardware, so they are replaced.
// What is tested here is the game loop: input, timing, game over and stopping.
vi.mock("./snakeRenderer", () => ({ renderSnake: vi.fn(), EFFECT_MS: 400 }));
vi.mock("../../audio/sounds", () => ({
  initAudio: vi.fn(),
  playStartSound: vi.fn(),
  playEatSound: vi.fn(),
  playGameOverSound: vi.fn(),
}));

// The game asks for the next frame with requestAnimationFrame. Here the test
// decides when a frame happens, with the time it wants.
let pendingFrame: ((time: number) => void) | null = null;
const cancelFrame = vi.fn();

function runFrame(time: number): void {
  const frame = pendingFrame;
  pendingFrame = null;
  frame?.(time);
}

// The state the game drew in its last frame
function lastState(): SnakeState {
  return vi.mocked(renderSnake).mock.calls.at(-1)?.[1] as SnakeState;
}

function press(key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, cancelable: true });
  window.dispatchEvent(event);
  return event;
}

function startGame(game: PixelViper, overrides: Partial<GameOptions> = {}): GameOptions {
  const options: GameOptions = {
    canvas: { getContext: () => ({}) } as unknown as HTMLCanvasElement,
    seed: 1,
    modifiers: [],
    onScore: vi.fn(),
    onGameOver: vi.fn(),
    ...overrides,
  };
  game.start(options);
  return options;
}

let game: PixelViper;

beforeEach(() => {
  pendingFrame = null;
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (callback: (time: number) => void) => {
    pendingFrame = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", cancelFrame);
  game = new PixelViper();
});
afterEach(() => {
  game.stop();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("PixelViper: starting", () => {
  it("draws a frame and asks for the next one", () => {
    startGame(game);

    runFrame(100);

    expect(initAudio).toHaveBeenCalled();
    expect(playStartSound).toHaveBeenCalledTimes(1);
    expect(renderSnake).toHaveBeenCalledTimes(1);
    expect(pendingFrame).not.toBeNull();
  });

  it("does nothing when the canvas has no 2d context", () => {
    startGame(game, { canvas: { getContext: () => null } as unknown as HTMLCanvasElement });

    expect(pendingFrame).toBeNull();
    expect(initAudio).not.toHaveBeenCalled();
    expect(playStartSound).not.toHaveBeenCalled();
  });

  it("always starts from the same state with the same seed", () => {
    startGame(game);
    runFrame(100);
    const first = lastState().food;
    game.stop();

    startGame(game);
    runFrame(100);

    expect(lastState().food).toEqual(first);
  });
});

describe("PixelViper: timing", () => {
  // The snake starts in the middle of the grid and moves right
  const startX = Math.floor(GRID_SIZE / 2);

  it("does not move the snake before 150 ms have passed", () => {
    startGame(game);

    runFrame(100);

    expect(lastState().snake[0].x).toBe(startX);
  });

  it("moves the snake one step after 150 ms", () => {
    startGame(game);
    runFrame(100);

    runFrame(200); // 200 ms in total, one step needs 150 ms

    expect(lastState().snake[0].x).toBe(startX + 1);
  });

  it("moves twice as fast with the turbo modifier", () => {
    startGame(game, { modifiers: ["turbo"] });

    runFrame(100); // one step needs only 75 ms
    runFrame(200);

    expect(lastState().snake[0].x).toBe(startX + 2);
  });

  it("caps the time of one frame, so a paused tab does not make the snake jump", () => {
    startGame(game);

    runFrame(60_000); // the tab was paused for a minute

    // Only 100 ms count, which is less than one step. Without the cap the
    // snake would run a whole minute ahead and crash into the wall.
    expect(lastState().snake[0].x).toBe(startX);
    expect(lastState().gameOver).toBe(false);
  });
});

describe("PixelViper: steering", () => {
  it("turns the snake with the arrow keys", () => {
    startGame(game);

    press("ArrowUp");
    runFrame(100);
    runFrame(200);

    expect(lastState().direction).toBe("up");
  });

  it("also understands the WASD keys", () => {
    startGame(game);

    press("s");
    runFrame(100);
    runFrame(200);

    expect(lastState().direction).toBe("down");
  });

  it("swaps left and right with the mirror modifier", () => {
    startGame(game, { modifiers: ["mirror"] });
    press("ArrowUp");
    runFrame(100);
    runFrame(200); // the snake now moves up

    press("ArrowLeft"); // mirrored: this means right
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("right");
  });

  it("does not swap left and right without the modifier", () => {
    startGame(game);
    press("ArrowUp");
    runFrame(100);
    runFrame(200);

    press("ArrowLeft");
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("left");
  });

  it("keeps the arrow keys from scrolling the page, but leaves other keys alone", () => {
    startGame(game);

    expect(press("ArrowDown").defaultPrevented).toBe(true);
    expect(press("x").defaultPrevented).toBe(false);
  });

  it("ignores keys when no game is running", () => {
    startGame(game);
    game.stop();

    expect(press("ArrowUp").defaultPrevented).toBe(false);
  });
});

describe("PixelViper: game over and stopping", () => {
  it("reports game over once and stops the loop when the snake hits the wall", () => {
    const options = startGame(game);

    let time = 0;
    while (pendingFrame !== null && time < 60_000) {
      time += 100;
      runFrame(time);
    }

    expect(options.onGameOver).toHaveBeenCalledTimes(1);
    expect(playGameOverSound).toHaveBeenCalledTimes(1);
    expect(pendingFrame).toBeNull();
  });

  it("stop cancels the next frame and ends the game", () => {
    startGame(game);
    runFrame(100);

    game.stop();

    expect(cancelFrame).toHaveBeenCalled();
    expect(press("ArrowUp").defaultPrevented).toBe(false);
  });

  it("starting again never runs two loops at once", () => {
    startGame(game);
    runFrame(100);

    startGame(game);

    expect(cancelFrame).toHaveBeenCalled();
  });
});

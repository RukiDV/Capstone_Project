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

// A real canvas element (the swipe listeners need one), but without drawing, jsdom has no 2d context
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];
  return canvas;
}

// A finger on the canvas. jsdom has no PointerEvent, but a MouseEvent with this type name reaches the same listeners.
// Every finger has an id (pointerId), the first finger here is 1.
function touch(canvas: HTMLCanvasElement, type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel" | "pointerleave", x: number, y: number, pointerId = 1): void {
  const event = new MouseEvent(type, { clientX: x, clientY: y });
  Object.defineProperty(event, "pointerId", { value: pointerId });
  canvas.dispatchEvent(event);
}

function startGame(game: PixelViper, overrides: Partial<GameOptions> = {}): GameOptions {
  const options: GameOptions = {
    canvas: createCanvas(),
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

describe("PixelViper: steer (the on-screen buttons)", () => {
  it("turns the snake", () => {
    startGame(game);
    game.steer("down");
    runFrame(100);
    runFrame(200);

    expect(lastState().direction).toBe("down");
  });

  it("swaps left and right with the mirror modifier", () => {
    startGame(game, { modifiers: ["mirror"] });
    game.steer("up");
    runFrame(100);
    runFrame(200);

    game.steer("left"); // mirrored: this means right
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("right");
  });

  it("does nothing when no game runs", () => {
    expect(() => game.steer("up")).not.toThrow();
  });
});

describe("PixelViper: swipe steering", () => {
  // Starts a game on its own canvas and lets the snake run up first, so a turn to the left or right is allowed
  function startMovingUp(modifiers: GameOptions["modifiers"] = []): HTMLCanvasElement {
    const options = startGame(game, { modifiers });
    press("ArrowUp");
    runFrame(100);
    runFrame(200);
    return options.canvas;
  }

  it("turns the snake with a swipe", () => {
    const canvas = startMovingUp();

    touch(canvas, "pointerdown", 100, 100);
    touch(canvas, "pointermove", 40, 105); // 60 to the left
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("left");
  });

  it("does not turn the snake on a tap or a small move", () => {
    const canvas = startMovingUp();

    touch(canvas, "pointerdown", 100, 100);
    touch(canvas, "pointermove", 110, 95);
    touch(canvas, "pointerup", 110, 95);
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("up");
  });

  it("ignores a move of a finger that is not down", () => {
    const canvas = startMovingUp();

    touch(canvas, "pointermove", 300, 100); // no pointerdown before
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("up");
  });

  it("swaps left and right for a swipe with the mirror modifier", () => {
    const canvas = startMovingUp(["mirror"]);

    touch(canvas, "pointerdown", 100, 100);
    touch(canvas, "pointermove", 40, 100); // a swipe to the left means right
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("right");
  });

  it("lets one long move turn the snake twice, because the start moves along", () => {
    const canvas = startMovingUp();

    touch(canvas, "pointerdown", 100, 100);
    touch(canvas, "pointermove", 160, 100); // right, the start is now (160, 100)
    touch(canvas, "pointermove", 160, 130); // 30 down from the new start (from the old one it would be mostly "right")
    runFrame(300);
    runFrame(400);
    runFrame(500);

    expect(lastState().direction).toBe("down");
  });

  it("ignores a second finger: it neither takes over the start point nor steers", () => {
    const canvas = startMovingUp();

    touch(canvas, "pointerdown", 100, 100, 1);
    touch(canvas, "pointerdown", 300, 300, 2); // a second finger lands somewhere else
    touch(canvas, "pointermove", 305, 300, 2); // and wiggles a little
    touch(canvas, "pointermove", 40, 105, 1); // the first finger swipes 60 to the left, measured from its own start
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("left");
  });

  it("does not let the second finger steer", () => {
    const canvas = startMovingUp();
    touch(canvas, "pointerdown", 100, 100, 1);

    touch(canvas, "pointermove", 10, 100, 2); // a far move, but of the wrong finger
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("up");
  });

  it("keeps the swipe of the first finger when the second one is lifted", () => {
    const canvas = startMovingUp();
    touch(canvas, "pointerdown", 100, 100, 1);
    touch(canvas, "pointerdown", 300, 300, 2);

    touch(canvas, "pointerup", 300, 300, 2);
    touch(canvas, "pointermove", 40, 100, 1);
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("left");
  });

  it.each(["pointerup", "pointercancel", "pointerleave"] as const)("forgets the finger after %s", (ending) => {
    const canvas = startMovingUp();
    touch(canvas, "pointerdown", 100, 100);
    touch(canvas, ending, 100, 100);

    touch(canvas, "pointermove", 20, 100); // a far move, but the finger is gone
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("up");
  });

  // A new game starts moving right, so a swipe down would turn it, if it were heard
  it("does not listen to the old canvas after stop", () => {
    const oldCanvas = startMovingUp();
    game.stop();
    startGame(game);

    touch(oldCanvas, "pointerdown", 100, 100);
    touch(oldCanvas, "pointermove", 100, 180);
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("right");
  });

  it("forgets a finger that was down when the game stopped", () => {
    const options = startGame(game);
    touch(options.canvas, "pointerdown", 100, 100);
    game.stop();
    startGame(game, { canvas: options.canvas }); // the same canvas again

    touch(options.canvas, "pointermove", 100, 180); // no new pointerdown
    runFrame(300);
    runFrame(400);

    expect(lastState().direction).toBe("right");
  });
});

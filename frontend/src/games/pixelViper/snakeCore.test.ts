import { describe, it, expect } from "vitest";
import { createRandom } from "../../engine/random";
import {
  FOOD_POINTS,
  GRID_SIZE,
  MAX_QUEUED_TURNS,
  STEP_MS,
  createSnakeGame,
  placeFood,
  turn,
  update,
} from "./snakeCore";
import type { Cell, SnakeState } from "./snakeCore";

// A fixed "random" function. The tests do not depend on luck.
const fixedRandom = () => 0.5;

// Builds a state for a test: the normal start state with some fields replaced.
function makeState(changes: Partial<SnakeState> = {}): SnakeState {
  return { ...createSnakeGame(fixedRandom), ...changes };
}

// Lets exactly one step pass.
function step(state: SnakeState): SnakeState {
  return update(state, STEP_MS, STEP_MS, fixedRandom);
}

function isOnSnake(cell: Cell | null, snake: Cell[]): boolean {
  return cell !== null && snake.some((part) => part.x === cell.x && part.y === cell.y);
}

describe("createSnakeGame", () => {
  it("starts with three cells in one row, head on the right", () => {
    const state = createSnakeGame(fixedRandom);

    expect(state.snake).toHaveLength(3);
    expect(state.snake.every((part) => part.y === state.snake[0].y)).toBe(true);
    expect(state.snake[0].x).toBeGreaterThan(state.snake[1].x);
    expect(state.snake[1].x).toBeGreaterThan(state.snake[2].x);
  });

  it("starts moving right with score 0 and a running game", () => {
    const state = createSnakeGame(fixedRandom);

    expect(state.direction).toBe("right");
    expect(state.queue).toEqual([]);
    expect(state.score).toBe(0);
    expect(state.gameOver).toBe(false);
  });

  it("puts the first food on a free cell inside the board", () => {
    const state = createSnakeGame(createRandom(1));

    expect(state.food).not.toBeNull();
    expect(isOnSnake(state.food, state.snake)).toBe(false);
    expect(state.food!.x).toBeGreaterThanOrEqual(0);
    expect(state.food!.x).toBeLessThan(GRID_SIZE);
    expect(state.food!.y).toBeGreaterThanOrEqual(0);
    expect(state.food!.y).toBeLessThan(GRID_SIZE);
  });

  it("gives the same food for the same seed", () => {
    expect(createSnakeGame(createRandom(42)).food).toEqual(createSnakeGame(createRandom(42)).food);
  });
});

describe("placeFood", () => {
  it("never puts food on the snake", () => {
    const snake = makeState().snake;

    for (let seed = 1; seed <= 200; seed++) {
      expect(isOnSnake(placeFood(snake, createRandom(seed)), snake)).toBe(false);
    }
  });

  it("picks the only free cell", () => {
    const board: Cell[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        board.push({ x, y });
      }
    }
    const almostFull = board.filter((cell) => !(cell.x === 7 && cell.y === 3));

    expect(placeFood(almostFull, fixedRandom)).toEqual({ x: 7, y: 3 });
  });

  it("returns null when the snake covers the whole board", () => {
    const board: Cell[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        board.push({ x, y });
      }
    }

    expect(placeFood(board, fixedRandom)).toBeNull();
  });
});

describe("turn", () => {
  it("adds a sideways turn to the queue", () => {
    expect(turn(makeState(), "up").queue).toEqual(["up"]);
  });

  it("ignores a 180 degree turn", () => {
    expect(turn(makeState(), "left").queue).toEqual([]);
  });

  it("ignores the direction the snake already has", () => {
    expect(turn(makeState(), "right").queue).toEqual([]);
  });

  it("keeps two quick turns in order (up, then left)", () => {
    const afterUp = turn(makeState(), "up");
    const afterLeft = turn(afterUp, "left");

    expect(afterLeft.queue).toEqual(["up", "left"]);
  });

  it("does not let two quick key presses turn the snake into itself", () => {
    // moving right: up is fine, but down after up would be a 180 degree turn
    const afterUp = turn(makeState(), "up");
    const afterDown = turn(afterUp, "down");

    expect(afterDown.queue).toEqual(["up"]);
  });

  it("does not queue the same turn twice", () => {
    const afterUp = turn(makeState(), "up");

    expect(turn(afterUp, "up").queue).toEqual(["up"]);
  });

  it("ignores more turns when the queue is full", () => {
    // right -> up -> left are queued, a third key has to wait
    const full = turn(turn(makeState(), "up"), "left");

    expect(full.queue).toHaveLength(MAX_QUEUED_TURNS);
    expect(turn(full, "down").queue).toEqual(["up", "left"]);
  });

  it("ignores key presses after game over", () => {
    expect(turn(makeState({ gameOver: true }), "up").queue).toEqual([]);
  });

  it("does not change the old state", () => {
    const state = makeState();
    turn(state, "up");

    expect(state.queue).toEqual([]);
  });
});

describe("update: moving", () => {
  it("does not move before enough time has passed", () => {
    const state = makeState();
    const next = update(state, STEP_MS - 1, STEP_MS, fixedRandom);

    expect(next.snake).toEqual(state.snake);
    expect(next.msSinceMove).toBe(STEP_MS - 1);
  });

  it("moves one cell in the current direction after one step", () => {
    const state = makeState();
    const next = step(state);

    expect(next.snake).toHaveLength(3);
    expect(next.snake[0]).toEqual({ x: state.snake[0].x + 1, y: state.snake[0].y });
    expect(next.snake[1]).toEqual(state.snake[0]);
    expect(next.snake[2]).toEqual(state.snake[1]);
  });

  it("adds up several small time slices", () => {
    let state = makeState();
    for (let i = 0; i < 10; i++) {
      state = update(state, 16, STEP_MS, fixedRandom); // 160 ms in total
    }

    expect(state.snake[0].x).toBe(makeState().snake[0].x + 1);
  });

  it("keeps the leftover time for the next step", () => {
    const next = update(makeState(), STEP_MS + 10, STEP_MS, fixedRandom);

    expect(next.msSinceMove).toBe(10);
  });

  it("turns at the next step", () => {
    const state = turn(makeState(), "up");
    const next = step(state);

    expect(next.direction).toBe("up");
    expect(next.snake[0]).toEqual({ x: state.snake[0].x, y: state.snake[0].y - 1 });
  });

  it("makes queued turns one per step (up, then left)", () => {
    const start = turn(turn(makeState(), "up"), "left");
    const head = start.snake[0];

    const afterFirst = step(start);
    expect(afterFirst.direction).toBe("up");
    expect(afterFirst.queue).toEqual(["left"]);
    expect(afterFirst.snake[0]).toEqual({ x: head.x, y: head.y - 1 });

    const afterSecond = step(afterFirst);
    expect(afterSecond.direction).toBe("left");
    expect(afterSecond.queue).toEqual([]);
    expect(afterSecond.snake[0]).toEqual({ x: head.x - 1, y: head.y - 1 });
  });

  it("moves faster with a smaller step time (turbo)", () => {
    const state = makeState();
    const next = update(state, STEP_MS / 2, STEP_MS / 2, fixedRandom);

    expect(next.snake[0].x).toBe(state.snake[0].x + 1);
  });

  it("does not change the old state", () => {
    const state = makeState();
    const copy = structuredClone(state);
    step(state);

    expect(state).toEqual(copy);
  });

  it("does nothing after game over", () => {
    const state = makeState({ gameOver: true });

    expect(step(state)).toBe(state);
  });
});

describe("update: eating", () => {
  const head = makeState().snake[0];
  const foodInFront = { x: head.x + 1, y: head.y };

  it("makes the snake one cell longer", () => {
    expect(step(makeState({ food: foodInFront })).snake).toHaveLength(4);
  });

  it("gives points", () => {
    expect(step(makeState({ food: foodInFront })).score).toBe(FOOD_POINTS);
  });

  it("places new food that is not on the snake", () => {
    const next = step(makeState({ food: foodInFront }));

    expect(next.food).not.toBeNull();
    expect(next.food).not.toEqual(foodInFront);
    expect(isOnSnake(next.food, next.snake)).toBe(false);
  });

  it("leaves length, score and food alone when nothing is eaten", () => {
    const state = makeState({ food: { x: 0, y: 0 } });
    const next = step(state);

    expect(next.snake).toHaveLength(3);
    expect(next.score).toBe(0);
    expect(next.food).toEqual({ x: 0, y: 0 });
  });
});

describe("update: dying", () => {
  const lastCell = GRID_SIZE - 1;

  it("ends the game when the snake hits the right wall", () => {
    const snake = [{ x: lastCell, y: 5 }, { x: lastCell - 1, y: 5 }];
    const next = step(makeState({ snake, direction: "right" }));

    expect(next.gameOver).toBe(true);
  });

  it("ends the game when the snake hits the left wall", () => {
    const snake = [{ x: 0, y: 5 }, { x: 1, y: 5 }];
    const next = step(makeState({ snake, direction: "left" }));

    expect(next.gameOver).toBe(true);
  });

  it("ends the game when the snake hits the top wall", () => {
    const snake = [{ x: 5, y: 0 }, { x: 5, y: 1 }];
    const next = step(makeState({ snake, direction: "up" }));

    expect(next.gameOver).toBe(true);
  });

  it("ends the game when the snake hits the bottom wall", () => {
    const snake = [{ x: 5, y: lastCell }, { x: 5, y: lastCell - 1 }];
    const next = step(makeState({ snake, direction: "down" }));

    expect(next.gameOver).toBe(true);
  });

  it("keeps the snake on its last cells when it hits a wall", () => {
    const snake = [{ x: lastCell, y: 5 }, { x: lastCell - 1, y: 5 }];
    const next = step(makeState({ snake }));

    expect(next.snake).toEqual(snake);
  });

  it("does not end the game on the last cell of the board", () => {
    const snake = [{ x: lastCell - 1, y: 5 }, { x: lastCell - 2, y: 5 }];
    const next = step(makeState({ snake }));

    expect(next.gameOver).toBe(false);
    expect(next.snake[0]).toEqual({ x: lastCell, y: 5 });
  });

  it("ends the game when the snake runs into its own body", () => {
    // head (5,5) moves right into (6,5), which is a body cell
    const snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }, { x: 6, y: 4 }];
    const next = step(makeState({ snake, direction: "up", queue: ["right"], food: { x: 0, y: 0 } }));

    expect(next.gameOver).toBe(true);
  });

  it("lets the head enter the cell the tail is leaving", () => {
    // 2 x 2 square: the head moves right into the tail cell, the tail moves away
    const snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];
    const next = step(makeState({ snake, direction: "up", queue: ["right"], food: { x: 0, y: 0 } }));

    expect(next.gameOver).toBe(false);
  });

  it("ends the game when the head enters the tail cell while eating", () => {
    // same square, but the food is in the tail cell: the snake grows, the tail stays
    const snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];
    const next = step(makeState({ snake, direction: "up", queue: ["right"], food: { x: 6, y: 5 } }));

    expect(next.gameOver).toBe(true);
  });
});

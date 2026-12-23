// Pixel Viper game core: the rules of the game.
// No browser code here (no window, document or canvas), so it can be tested
// and reused later in a mobile app.

import type { Direction } from "../../engine/game";

// The four directions the snake can move in (defined in the engine, because every game is steered with them)
export type { Direction };

// One square of the grid. x goes to the right, y goes down, (0, 0) is the top left.
export interface Cell {x: number; y: number}

// Everything the game has to remember at any moment.
export interface SnakeState {
  snake: Cell[],            // all cells of the snake, snake[0] is the head
  direction: Direction,     // the direction of the last move
  queue: Direction[],       // turns the player pressed that the snake has not made yet, oldest first
  food: Cell | null,        // where the food is, null if the board is full
  score: number,
  gameOver: boolean,
  msSinceMove: number,      // time collected since the snake last moved
}

export const GRID_SIZE = 20;   // the board is 20 x 20 cells
export const STEP_MS = 150;    // time between two moves at normal speed
export const FOOD_POINTS = 10; // score for one food
export const MAX_QUEUED_TURNS = 2; // how many turns can wait for their step; more would make the snake lag behind the keys

// The opposite of each direction. Used to block 180 degree turns
const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  right: "left",
  left: "right",
};

// How one step in each direction changes the position (y grows downwards, so up is -1)
const STEP: Record<Direction, Cell> = {
  up: { x: 0 , y: -1 },
  down: { x: 0, y: 1 },
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
};

// Picks a random free cell for the food.
// We collect all free cells first and then pick one of them. Trying random cells
// until one is free could loop forever on a full board and freeze the game.
// Returns null if the snake covers the whole board (the player has won).
export function placeFood(snake: Cell[], random: () => number): Cell | null {
  const freeCells: Cell[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const onSnake = snake.some((part) => part.x === x && part.y === y);
      if (!onSnake) {
        freeCells.push({ x, y });
      }
    }
  }
  if (freeCells.length === 0) {
    return null;
  }
  return freeCells[Math.floor(random() * freeCells.length)];
}

// Creates the starting state: a snake of three cells in the middle row.
// It starts moving right on its own, the player only steers it.
export function createSnakeGame(random: () => number): SnakeState {
  const middle = Math.floor(GRID_SIZE / 2);
  const snake = [{x: middle, y: middle}, {x: middle -1, y: middle}, {x: middle - 2, y: middle}];
  return {
    snake,
    direction: "right",
    queue: [],
    food: placeFood(snake, random),
    score: 0,
    gameOver: false,
    msSinceMove: 0,
  };
}

// Handles a key press: the player wants to turn the snake.
// The turn is added to the queue, the snake makes one queued turn per step.
// So two quick key presses (up, then left) both count, one per step.
// Returns a new state and leaves the old one unchanged.
export function turn(state: SnakeState, action: Direction): SnakeState {
  // After game over, key presses do nothing
  if (state.gameOver) {
    return state;
  }
  // Compare with the last turn that is already planned, not with the current move.
  // Otherwise "up, then down" would be allowed and the snake would run into itself.
  const last = state.queue.at(-1) ?? state.direction;
  // Same direction changes nothing, the opposite one is a 180 degree turn
  if (action === last || action === OPPOSITE[last]) {
    return state;
  }
  // Too many waiting turns: ignore the key
  if (state.queue.length >= MAX_QUEUED_TURNS) {
    return state;
  }
  return {...state, queue: [...state.queue, action]};
}

// Advances the game by deltaMs (the time since the last call).
// The snake only moves when enough time has passed (stepMs), a smaller stepMs
// means a faster game. Returns a new state and leaves the old one unchanged.
// `random` is only needed to place new food.
export function update(state: SnakeState, deltaMs: number, stepMs: number, random: () => number): SnakeState {
  if (state.gameOver) {
    return state;
  }
  // Collect the time. Not enough time has passed yet, so the snake stays where it is.
  const msSinceMove = state.msSinceMove + deltaMs;
  if (msSinceMove < stepMs) {
    return {...state, msSinceMove};
  }
  // Time for a move: the new head is one step away from the old head
  const head = state.snake[0];
  // This move uses the oldest waiting turn, or keeps going straight if there is none
  const moveDirection = state.queue[0] ?? state.direction;
  const step = STEP[moveDirection];
  const newHead = {x: head.x + step.x, y: head.y + step.y};
  const ate = state.food !== null && newHead.x === state.food.x && newHead.y === state.food.y;
  
  // The snake moves by adding the new head and dropping the last cell (the tail).
  const newSnake = ate ? [newHead, ...state.snake] : [newHead, ...state.snake.slice(0, -1)];
  
  // Wall: the board has cells 0 to GRID_SIZE - 1, so GRID_SIZE is already outside
  const hitWall = newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE;
  
  // The tail moves away during a move, so the head may enter its cell.
  // After eating, the tail stays, so then it counts as a blocking cell.
  const body = ate ? state.snake : state.snake.slice(0, -1);
  const hitSelf = body.some((part) => part.x === newHead.x && part.y === newHead.y);

  // Game over: the snake stays on its last valid cells and does not move into the wall
  if (hitWall || hitSelf) {
    return {...state, gameOver: true};
  }

  return {
    ...state,
    snake: newSnake,
    // The turn that was just used becomes the real direction and leaves the queue
    direction: moveDirection,
    queue: state.queue.slice(1),
    // Eating gives points and new food, placed on a free cell of the new snake
    food: ate ? placeFood(newSnake, random) : state.food,
    score: ate ? state.score + FOOD_POINTS : state.score,
    // Keep the leftover time for the next step instead of resetting to 0
    msSinceMove: msSinceMove - stepMs,
  };
}

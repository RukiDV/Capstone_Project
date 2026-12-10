import { GRID_SIZE } from "./snakeCore";
import type { Cell, SnakeState } from "./snakeCore";

const COLORS = {
  background: "#141A33",
  grid: "#2A3566",
  snake: "#39FF88",
  snakeAlt: "#1F9E52",
  head: "#E8ECFF",
  food: "#FF3DA5",
}

export interface ScoreEffect {
  cell: Cell;        // where the food was eaten
  startedAt: number; // loop time in ms when it started
}

export const EFFECT_MS = 400;

// Draws one grid cell as a filled square, with a 1 pixel gap so the cells
// look like separate blocks.
export function drawCell(context: CanvasRenderingContext2D, cell: Cell, color: string, cellSize: number): void {
  context.fillStyle = color;
  context.fillRect(cell.x * cellSize + 1, cell.y * cellSize + 1, cellSize - 2, cellSize - 2);
}

// Draws the whole game state: background, grid, food and snake (in this order,
// because what is drawn later covers what was drawn before).
export function renderSnake(context: CanvasRenderingContext2D, state: SnakeState, effects: ScoreEffect[], now: number): void {
  const cellSize = context.canvas.width / GRID_SIZE;

  // Background
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);

  // Grid lines
  context.fillStyle = COLORS.grid;
  context.globalAlpha = 0.35;
  for (let i = 1; i < GRID_SIZE; i++) {
    context.fillRect(i * cellSize, 0, 1, context.canvas.height); // vertical line
    context.fillRect(0, i * cellSize, context.canvas.width, 1);  // horizontal line
  }
  context.globalAlpha = 1.0;

  // Food
  if (state.food !== null) {
    drawCell(context, state.food, COLORS.food, cellSize);
  }

  // Snake: the head in its own color, the body in two alternating greens
  state.snake.forEach((part, index) => {
    const color = index === 0 ? COLORS.head : index % 2 === 0 ? COLORS.snake : COLORS.snakeAlt;
    drawCell(context, part, color, cellSize);
  });

  // Score effects: a growing, fading square around the cell where the snake ate
  for (const effect of effects) {
    const progress = (now - effect.startedAt) / EFFECT_MS; // 0 = just started, 1 = done
    const grow = progress * cellSize; // the ring gets bigger over time
    const size = cellSize + grow * 2;
    const x = effect.cell.x * cellSize - grow;
    const y = effect.cell.y * cellSize - grow;

    context.globalAlpha = 1 - progress; // fades out
    context.strokeStyle = COLORS.food; // outline of a square, growing around the cell
    context.lineWidth = 3;
    context.strokeRect(x, y, size, size);
  }
  context.globalAlpha = 1.0; // always reset afterwards
}
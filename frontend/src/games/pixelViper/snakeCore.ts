// Pixel Viper game core:

// The four directions the snake can move in
export type Direction = "up" | "down" | "right" | "left";

// One square of the grid. x goes to the right, y goes down, (0, 0) is the top left.
export interface Cell {x: number; y: number}

// Everything the game has to remember at any moment.
export interface SnakeState {
  snake: Cell[],            // all cells of the snake, snake[0] is the head
  direction: Direction,     // the direction of the last move
  nextDirection: Direction, // the direction the player wants for the next move
  food: Cell,               // where the food is
  score: number,
  gameOver: boolean,
  msSinceMove: number,      // time collected since the snake last moved
}

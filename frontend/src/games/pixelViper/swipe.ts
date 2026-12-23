import type { Direction } from "./snakeCore";

// How far the finger must move (in screen pixels) before it counts as a swipe.
// Below this, a tap or a small wobble does nothing.
export const MIN_SWIPE_DISTANCE = 30;

// Turns a finger movement (dx to the right, dy downwards) into a direction.
// Returns null when the movement is too short to be a swipe.
export function swipeToDirection(dx: number, dy: number, minDistance = MIN_SWIPE_DISTANCE): Direction | null {
  const horizontal = Math.abs(dx);
  const vertical = Math.abs(dy);

  if (Math.max(horizontal, vertical) < minDistance) {
    return null;
  }
  // The longer movement decides. On an exact tie the vertical one wins.
  if (horizontal > vertical) {
    return dx > 0 ? "right" : "left";
  }
  // On a screen the y axis points down, so a positive dy means "down"
  return dy > 0 ? "down" : "up";
}

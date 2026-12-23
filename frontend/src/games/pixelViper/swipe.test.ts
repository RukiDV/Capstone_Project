import { describe, expect, it } from "vitest";
import { MIN_SWIPE_DISTANCE, swipeToDirection } from "./swipe";

describe("swipeToDirection", () => {
  it.each([
    { dx: 80, dy: 0, expected: "right" },
    { dx: -80, dy: 0, expected: "left" },
    { dx: 0, dy: 80, expected: "down" }, // the y axis of a screen points down
    { dx: 0, dy: -80, expected: "up" },
  ] as const)("turns a move of ($dx, $dy) into $expected", ({ dx, dy, expected }) => {
    expect(swipeToDirection(dx, dy)).toBe(expected);
  });

  it("ignores a tap and a small move", () => {
    expect(swipeToDirection(0, 0)).toBeNull();
    expect(swipeToDirection(10, -12)).toBeNull();
    expect(swipeToDirection(-MIN_SWIPE_DISTANCE + 1, 0)).toBeNull();
    expect(swipeToDirection(0, MIN_SWIPE_DISTANCE - 1)).toBeNull();
  });

  it("counts a move of exactly the minimum distance", () => {
    expect(swipeToDirection(MIN_SWIPE_DISTANCE, 0)).toBe("right");
    expect(swipeToDirection(0, -MIN_SWIPE_DISTANCE)).toBe("up");
  });

  it("lets the longer axis decide on a diagonal move", () => {
    expect(swipeToDirection(60, 40)).toBe("right");
    expect(swipeToDirection(-40, -60)).toBe("up");
    expect(swipeToDirection(-60, 59)).toBe("left");
  });

  it("lets the vertical axis win on an exact tie", () => {
    expect(swipeToDirection(50, 50)).toBe("down");
    expect(swipeToDirection(-50, -50)).toBe("up");
  });

  it("uses a different minimum distance when it is given", () => {
    expect(swipeToDirection(20, 0, 10)).toBe("right");
    expect(swipeToDirection(20, 0, 25)).toBeNull();
  });

  it("ignores a long move when only one axis is checked against the minimum, not both", () => {
    // 29 on both axes is below 30 on each, so it is no swipe, even though the sum is long
    expect(swipeToDirection(29, 29)).toBeNull();
  });
});

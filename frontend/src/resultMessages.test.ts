import { describe, expect, it } from "vitest";
import { getResultMessages, isNewPersonalBest } from "./resultMessages";

const messages = (score: number, previousBest: number | null, pointsToNextRank: number | null) =>
  getResultMessages({ score, previousBest, pointsToNextRank });

describe("getResultMessages: comparison with the personal best", () => {
  it("says new personal best on the first run, without a number to compare", () => {
    expect(messages(120, null, null).best).toBe("New personal best!");
  });

  it("says new personal best with the gain when the run beats the old best", () => {
    expect(messages(80, 50, null).best).toBe("New personal best! +30");
  });

  it("says so when the run is as good as the best", () => {
    expect(messages(50, 50, null).best).toBe("Same as your personal best");
  });

  it("says how many points are missing to the best when the run is worse", () => {
    expect(messages(20, 80, null).best).toBe("60 points from your best");
  });

  it("uses the singular for one point", () => {
    expect(messages(79, 80, null).best).toBe("1 point from your best");
    expect(messages(80, 79, null).best).toBe("New personal best! +1");
  });
});

describe("getResultMessages: distance to the next rank", () => {
  it("says how many points are missing to the next rank", () => {
    expect(messages(100, 100, 40).nextRank).toBe("40 to next rank");
  });

  it("says that the player is first when no rank is above", () => {
    expect(messages(100, 100, null).nextRank).toBe("You are first!");
  });

  it("does not mix up the two messages", () => {
    expect(messages(20, 80, 15)).toEqual({ best: "60 points from your best", nextRank: "15 to next rank" });
  });
});

describe("isNewPersonalBest", () => {
  it("is true on the first run, because there is nothing to compare with", () => {
    expect(isNewPersonalBest(10, null)).toBe(true);
  });

  it("is true only when the score is higher than the best before", () => {
    expect(isNewPersonalBest(121, 120)).toBe(true);
    expect(isNewPersonalBest(120, 120)).toBe(false);
    expect(isNewPersonalBest(119, 120)).toBe(false);
  });
});

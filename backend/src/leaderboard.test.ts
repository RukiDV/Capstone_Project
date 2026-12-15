import { describe, expect, it } from "vitest";
import { addRanks } from "./leaderboard.js";

const ranksOf = (scores: number[]) => addRanks(scores.map((score) => ({ score }))).map((row) => row.rank);

describe("addRanks", () => {
  it("returns an empty list for no rows", () => {
    expect(addRanks([])).toEqual([]);
  });

  it("gives ranks 1, 2, 3 to different scores", () => {
    expect(ranksOf([30, 20, 10])).toEqual([1, 2, 3]);
  });

  it("gives players with the same score the same rank and skips the next one", () => {
    expect(ranksOf([30, 20, 20, 10])).toEqual([1, 2, 2, 4]);
  });

  it("gives everybody rank 1 when all scores are the same", () => {
    expect(ranksOf([5, 5, 5])).toEqual([1, 1, 1]);
  });

  it("keeps the other fields of every row", () => {
    const rows = [{ score: 9, displayName: "Ann" }];

    expect(addRanks(rows)).toEqual([{ score: 9, displayName: "Ann", rank: 1 }]);
  });

  it("does not change the rows it was given", () => {
    const rows = [{ score: 9 }];

    addRanks(rows);

    expect(rows).toEqual([{ score: 9 }]);
  });
});

import { describe, expect, it } from "vitest";
import { validateScoreInput } from "./validateScore.js";

const TODAY = "2026-12-14";

describe("validateScoreInput", () => {
  describe("valid input", () => {
    it("accepts a free play run", () => {
      expect(validateScoreInput({ score: 120, mode: "free" }, TODAY)).toEqual({
        ok: true,
        data: { score: 120, mode: "free" },
      });
    });

    it("accepts a daily run with today's date", () => {
      expect(validateScoreInput({ score: 50, mode: "daily", date: TODAY }, TODAY)).toEqual({
        ok: true,
        data: { score: 50, mode: "daily", date: TODAY },
      });
    });

    it("drops a date that is sent with a free play run", () => {
      const result = validateScoreInput({ score: 10, mode: "free", date: TODAY }, TODAY);

      expect(result).toEqual({ ok: true, data: { score: 10, mode: "free" } });
    });

    it("ignores other fields, like a player sent by the client", () => {
      const result = validateScoreInput({ score: 10, mode: "free", player: "someone-else", admin: true }, TODAY);

      expect(result).toEqual({ ok: true, data: { score: 10, mode: "free" } });
    });
  });

  describe("invalid score", () => {
    const message = { ok: false, error: "Score must be a positive number" };

    it.each([
      ["missing", undefined],
      ["null", null],
      ["zero", 0],
      ["negative", -5],
      ["not a whole number", 1.5],
      ["text", "abc"],
      ["a number as text", "10"],
      ["NaN", Number.NaN],
      ["infinite", Number.POSITIVE_INFINITY],
    ])("refuses a score that is %s", (_name, score) => {
      expect(validateScoreInput({ score, mode: "free" }, TODAY)).toEqual(message);
    });
  });

  describe("invalid mode", () => {
    const message = { ok: false, error: "Mode must be daily or free" };

    it.each([
      ["missing", undefined],
      ["unknown", "hard"],
      ["written in capital letters", "Daily"],
      ["not a text", 1],
    ])("refuses a mode that is %s", (_name, mode) => {
      expect(validateScoreInput({ score: 10, mode }, TODAY)).toEqual(message);
    });
  });

  describe("invalid date of a daily run", () => {
    const message = { ok: false, error: "Date must be today's challenge date (YYYY-MM-DD)" };

    it.each([
      ["missing", undefined],
      ["from another day", "2026-12-13"],
      ["in the wrong format", "14.12.2026"],
      ["not a text", 20261214],
    ])("refuses a date that is %s", (_name, date) => {
      expect(validateScoreInput({ score: 10, mode: "daily", date }, TODAY)).toEqual(message);
    });
  });

  describe("a body that is not an object", () => {
    it.each([
      ["missing", undefined],
      ["null", null],
      ["a text", "score=10"],
    ])("refuses a body that is %s", (_name, body) => {
      expect(validateScoreInput(body, TODAY)).toEqual({ ok: false, error: "Score must be a positive number" });
    });
  });

  it("reports the score first when score and mode are both wrong", () => {
    expect(validateScoreInput({ score: -1, mode: "hard" }, TODAY)).toEqual({
      ok: false,
      error: "Score must be a positive number",
    });
  });
});

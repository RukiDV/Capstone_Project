import { describe, expect, it } from "vitest";
import { validateLeaderboardQuery } from "./validateLeaderboardQuery.js";

const MODE_ERROR = "Mode must be daily or free";
const DATE_ERROR = "Date must be in the format YYYY-MM-DD";
const LIMIT_ERROR = "Limit must be a whole number between 1 and 100";

describe("validateLeaderboardQuery", () => {
  describe("valid queries", () => {
    it.each([
      ["free without anything else", { mode: "free" }, { mode: "free", limit: 20 }],
      ["daily with a date", { mode: "daily", date: "2026-12-15" }, { mode: "daily", date: "2026-12-15", limit: 20 }],
      ["a date sent with free play is dropped", { mode: "free", date: "2026-12-15" }, { mode: "free", limit: 20 }],
      ["a bad date is ignored for free play", { mode: "free", date: "nonsense" }, { mode: "free", limit: 20 }],
      ["the smallest limit", { mode: "free", limit: "1" }, { mode: "free", limit: 1 }],
      ["the biggest limit", { mode: "free", limit: "100" }, { mode: "free", limit: 100 }],
      ["a limit together with daily", { mode: "daily", date: "2026-12-15", limit: "5" }, { mode: "daily", date: "2026-12-15", limit: 5 }],
    ])("accepts %s", (_name, query, data) => {
      expect(validateLeaderboardQuery(query)).toEqual({ ok: true, data });
    });
  });

  describe("invalid mode", () => {
    it.each([
      ["no mode", { date: "2026-12-15" }],
      ["an unknown mode", { mode: "weekly" }],
      ["an empty mode", { mode: "" }],
      ["a mode as a list", { mode: ["daily"] }],
    ])("refuses %s", (_name, query) => {
      expect(validateLeaderboardQuery(query)).toEqual({ ok: false, error: MODE_ERROR });
    });

    it("refuses a missing query", () => {
      expect(validateLeaderboardQuery(undefined)).toEqual({ ok: false, error: MODE_ERROR });
    });
  });

  describe("invalid date (daily only)", () => {
    it.each([
      ["no date", { mode: "daily" }],
      ["the German format", { mode: "daily", date: "15.12.2026" }],
      ["text after the date", { mode: "daily", date: "2026-12-15abc" }],
      ["a short date", { mode: "daily", date: "2026-1-5" }],
      ["a date as a list", { mode: "daily", date: ["2026-12-15"] }],
    ])("refuses %s", (_name, query) => {
      expect(validateLeaderboardQuery(query)).toEqual({ ok: false, error: DATE_ERROR });
    });
  });

  describe("invalid limit", () => {
    it.each([
      ["zero", "0"],
      ["more than 100", "101"],
      ["a negative number", "-3"],
      ["a decimal number", "1.5"],
      ["text", "abc"],
      ["an empty value", ""],
      ["a list", ["1", "2"]],
      // Number(["5"]) would be 5, so only the "must be text" check refuses this
      ["a list with one valid number", ["5"]],
    ])("refuses %s", (_name, limit) => {
      expect(validateLeaderboardQuery({ mode: "free", limit })).toEqual({ ok: false, error: LIMIT_ERROR });
    });
  });
});

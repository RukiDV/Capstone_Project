// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { savePendingScore, takePendingScore } from "./pendingScore";

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

const KEY = "pixelvault.pendingScore";

describe("pending score", () => {
  it("gives back nothing when no score waits", () => {
    expect(takePendingScore()).toBeNull();
  });

  it("gives back a free run exactly as it was saved", () => {
    savePendingScore({ score: 120, mode: "free" });

    expect(takePendingScore()).toEqual({ score: 120, mode: "free" });
  });

  it("gives back a daily run with its date", () => {
    savePendingScore({ score: 90, mode: "daily", date: "2026-12-18" });

    expect(takePendingScore()).toEqual({ score: 90, mode: "daily", date: "2026-12-18" });
  });

  it("removes the score when it is taken, so it can only be sent once", () => {
    savePendingScore({ score: 120, mode: "free" });

    takePendingScore();

    expect(takePendingScore()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it("keeps only the latest score", () => {
    savePendingScore({ score: 120, mode: "free" });
    savePendingScore({ score: 30, mode: "free" });

    expect(takePendingScore()).toEqual({ score: 30, mode: "free" });
  });

  it("drops a date that was saved with a free run", () => {
    sessionStorage.setItem(KEY, JSON.stringify({ score: 5, mode: "free", date: "2026-12-18" }));

    expect(takePendingScore()).toEqual({ score: 5, mode: "free" });
  });

  it.each([
    ["broken JSON", "{not json"],
    ["a text", JSON.stringify("hello")],
    ["null", "null"],
    ["a list", "[]"],
    ["no score", JSON.stringify({ mode: "free" })],
    ["a score as text", JSON.stringify({ score: "50", mode: "free" })],
    ["a decimal score", JSON.stringify({ score: 5.5, mode: "free" })],
    ["a score of 0", JSON.stringify({ score: 0, mode: "free" })],
    ["a negative score", JSON.stringify({ score: -5, mode: "free" })],
    ["an unknown mode", JSON.stringify({ score: 50, mode: "hard" })],
    ["no mode", JSON.stringify({ score: 50 })],
    ["a daily run without date", JSON.stringify({ score: 50, mode: "daily" })],
    ["a daily run with a wrong date", JSON.stringify({ score: 50, mode: "daily", date: "tomorrow" })],
    ["a daily run with a date that is no text", JSON.stringify({ score: 50, mode: "daily", date: 20261218 })],
  ])("ignores a broken value (%s) and removes it", (_name, stored) => {
    sessionStorage.setItem(KEY, stored);

    expect(takePendingScore()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it("does not crash when the storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => savePendingScore({ score: 5, mode: "free" })).not.toThrow();
    expect(takePendingScore()).toBeNull();
  });
});

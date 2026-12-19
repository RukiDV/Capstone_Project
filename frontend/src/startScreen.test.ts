// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasStarted, markStarted } from "./startScreen";

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("startScreen", () => {
  it("has not started in a fresh tab", () => {
    expect(hasStarted()).toBe(false);
  });

  it("remembers that the player started", () => {
    markStarted();

    expect(hasStarted()).toBe(true);
  });

  it("does not count another stored value as started", () => {
    sessionStorage.setItem("pixelvault.started", "no");

    expect(hasStarted()).toBe(false);
  });

  it("does not crash when the storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => markStarted()).not.toThrow();
    expect(hasStarted()).toBe(false);
  });
});

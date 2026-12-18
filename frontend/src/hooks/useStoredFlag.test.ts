// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStoredFlag } from "./useStoredFlag";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("useStoredFlag", () => {
  it("starts with the default when nothing is stored", () => {
    expect(renderHook(() => useStoredFlag("k", true)).result.current[0]).toBe(true);
    expect(renderHook(() => useStoredFlag("k", false)).result.current[0]).toBe(false);
  });

  it("starts with the stored value, whatever the default is", () => {
    localStorage.setItem("k", "off");
    expect(renderHook(() => useStoredFlag("k", true)).result.current[0]).toBe(false);
    localStorage.setItem("k", "on");
    expect(renderHook(() => useStoredFlag("k", false)).result.current[0]).toBe(true);
  });

  it("uses the default for a stored value it does not know", () => {
    localStorage.setItem("k", "maybe");
    expect(renderHook(() => useStoredFlag("k", true)).result.current[0]).toBe(true);
  });

  it("toggles and remembers the new value", () => {
    const { result, unmount } = renderHook(() => useStoredFlag("k", true));

    act(() => result.current[1]());

    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem("k")).toBe("off");
    unmount();
    expect(renderHook(() => useStoredFlag("k", true)).result.current[0]).toBe(false);
  });

  it("still works when the storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = renderHook(() => useStoredFlag("k", true));

    expect(result.current[0]).toBe(true);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });
});

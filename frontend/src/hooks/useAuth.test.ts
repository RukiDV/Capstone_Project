// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "./useAuth";

const ann = { id: "1", username: "ann", displayName: "Ann", avatarUrl: "https://a/ann.png" };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useAuth", () => {
  it("starts in the loading state with nobody logged in", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    const { result } = renderHook(() => useAuth());

    expect(result.current.loading).toBe(true);
    expect(result.current.user).toBeNull();
  });

  it("loads the logged-in player", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(ann))));
    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toEqual(ann);
  });

  it("stays logged out when the server answers 401", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toBeNull();
  });

  it("treats an unreachable server as logged out", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toBeNull();
  });

  it("logout sends a POST and clears the player", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === "/api/auth/me" ? new Response(JSON.stringify(ann)) : new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.user).toEqual(ann));

    await act(async () => {
      await result.current.logout();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
    expect(result.current.user).toBeNull();
  });
});

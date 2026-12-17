// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTodayChallenge } from "./useTodayChallenge";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useTodayChallenge", () => {
  it("starts in the loading state", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    const { result } = renderHook(() => useTodayChallenge());

    expect(result.current).toEqual({ status: "loading" });
  });

  it("asks the server for today's challenge", () => {
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    renderHook(() => useTodayChallenge());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/challenge/today", { signal: expect.any(AbortSignal) });
  });

  it("is ready with the date when the server answers", async () => {
    const body = { date: "2026-12-17", seed: 123, modifiers: [] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
    const { result } = renderHook(() => useTodayChallenge());

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current).toEqual({ status: "ready", date: "2026-12-17", seed: 123, modifiers: [] });
  });

  it("keeps only the known modifiers of the challenge", async () => {
    const body = { date: "2026-12-17", seed: 123, modifiers: ["turbo", "bogus", 5, "mirror"] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
    const { result } = renderHook(() => useTodayChallenge());

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current).toEqual({ status: "ready", date: "2026-12-17", seed: 123, modifiers: ["turbo", "mirror"] });
  });

  it("is in the error state when the server answers with an error status", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    const { result } = renderHook(() => useTodayChallenge());

    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it.each([
    {},
    { date: 20261217, seed: 1, modifiers: [] },
    { date: null, seed: 1, modifiers: [] },
    { date: "2026-12-17", modifiers: [] },
    { date: "2026-12-17", seed: "1", modifiers: [] },
    { date: "2026-12-17", seed: 1.5, modifiers: [] },
    { date: "2026-12-17", seed: 1 },
    { date: "2026-12-17", seed: 1, modifiers: "turbo" },
  ])(
    "is in the error state when the answer is not date, seed and a list of modifiers: %j",
    async (body) => {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
      const { result } = renderHook(() => useTodayChallenge());

      await waitFor(() => expect(result.current.status).toBe("error"));
    },
  );

  it("gives up after 10 seconds and is in the error state when the server does not answer", async () => {
    // A signal that is already cancelled stands for "the 10 seconds are over"
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.signal?.aborted) throw new DOMException("The operation timed out", "TimeoutError");
        return new Promise(() => {}); // would never answer
      }),
    );
    const { result } = renderHook(() => useTodayChallenge());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(timeoutSpy).toHaveBeenCalledWith(10_000);
  });

  it("is in the error state when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    const { result } = renderHook(() => useTodayChallenge());

    await waitFor(() => expect(result.current.status).toBe("error"));
  });
});

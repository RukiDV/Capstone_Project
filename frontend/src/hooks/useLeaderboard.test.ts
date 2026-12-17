// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLeaderboard } from "./useLeaderboard";
import type { LeaderboardQuery } from "./useLeaderboard";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const ann = { rank: 1, score: 300, displayName: "Ann", avatarUrl: "https://a/ann.png", isMe: false };
const bob = { rank: 2, score: 200, displayName: "Bob", avatarUrl: "https://a/bob.png", isMe: true };

function stubAnswer(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function load(query: LeaderboardQuery) {
  return renderHook(() => useLeaderboard(query));
}

describe("useLeaderboard", () => {
  it("starts in the loading state", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    const { result } = load({ mode: "free" });

    expect(result.current).toEqual({ status: "loading" });
  });

  it("asks for the free play board", () => {
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    load({ mode: "free" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/leaderboard?mode=free", { signal: expect.any(AbortSignal) });
  });

  it("asks for the daily board of the given date", () => {
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    load({ mode: "daily", date: "2026-12-18" });

    expect(fetchMock).toHaveBeenCalledWith("/api/leaderboard?mode=daily&date=2026-12-18", {
      signal: expect.any(AbortSignal),
    });
  });

  it("is ready with the entries when the server answers", async () => {
    stubAnswer({ entries: [ann, bob] });
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current).toEqual({ status: "ready", entries: [ann, bob] });
  });

  it("is ready with an empty list when nobody has a score yet", async () => {
    stubAnswer({ entries: [] });
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current).toEqual({ status: "ready", entries: [] });
  });

  it("uses null when a player has no avatar", async () => {
    const { avatarUrl, ...withoutAvatar } = ann;
    void avatarUrl;
    stubAnswer({ entries: [withoutAvatar] });
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current).toEqual({ status: "ready", entries: [{ ...ann, avatarUrl: null }] });
  });

  it("is in the error state when the server answers with an error status", async () => {
    stubAnswer({ entries: [ann] }, 500);
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("is in the error state when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("is in the error state when the answer is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>oops</html>")));
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it.each([
    ["no entries", {}],
    ["entries is not a list", { entries: "none" }],
    ["a row that is not an object", { entries: [ann, 5] }],
    ["a row that is null", { entries: [null] }],
    ["a row without a rank", { entries: [{ ...ann, rank: undefined }] }],
    ["a text as score", { entries: [{ ...ann, score: "300" }] }],
    ["a number as name", { entries: [{ ...ann, displayName: 7 }] }],
    ["no isMe flag", { entries: [{ ...ann, isMe: undefined }] }],
    ["a text as isMe flag", { entries: [{ ...ann, isMe: "yes" }] }],
  ])("is in the error state for an answer with %s", async (_name, body) => {
    stubAnswer(body);
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("gives up after 10 seconds and is in the error state when the server does not answer", async () => {
    // A signal that is already cancelled stands for "the 10 seconds are over"
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.signal?.aborted) throw new DOMException("The operation timed out", "TimeoutError");
        return new Promise(() => {});
      }),
    );
    const { result } = load({ mode: "free" });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(timeoutSpy).toHaveBeenCalledWith(10_000);
  });
});

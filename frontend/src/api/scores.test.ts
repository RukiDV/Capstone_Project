import { afterEach, describe, expect, it, vi } from "vitest";
import { submitScore } from "./scores";

afterEach(() => {
  vi.unstubAllGlobals();
});

// What the server answers for a saved score
const fullAnswer = { rank: 1, personalBest: 50, previousBest: null, pointsToNextRank: null };

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("submitScore", () => {
  it("sends the score as JSON with a POST to /api/scores", async () => {
    const fetchMock = stubFetch(new Response(JSON.stringify(fullAnswer), { status: 201 }));

    await submitScore({ score: 50, mode: "free" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score: 50, mode: "free" }),
    });
  });

  it("sends the date of a daily run", async () => {
    const fetchMock = stubFetch(new Response(JSON.stringify(fullAnswer), { status: 201 }));

    await submitScore({ score: 50, mode: "daily", date: "2026-12-17" });

    const options = (fetchMock.mock.calls as unknown as [string, RequestInit][])[0][1];
    expect(JSON.parse(String(options.body))).toEqual({ score: 50, mode: "daily", date: "2026-12-17" });
  });

  it("is saved with rank, personal best and both distances when the server answers 201", async () => {
    stubFetch(
      new Response(
        JSON.stringify({ score: 50, mode: "free", rank: 3, personalBest: 80, previousBest: 80, pointsToNextRank: 40 }),
        { status: 201 },
      ),
    );

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({
      status: "saved",
      rank: 3,
      personalBest: 80,
      previousBest: 80,
      pointsToNextRank: 40,
    });
  });

  it("accepts null for the previous best and for the points to the next rank", async () => {
    stubFetch(new Response(JSON.stringify(fullAnswer), { status: 201 }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "saved", ...fullAnswer });
  });

  it("is not-logged-in when the server answers 401", async () => {
    stubFetch(new Response(JSON.stringify({ error: "Please log in to submit a score" }), { status: 401 }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "not-logged-in" });
  });

  it.each([400, 500])("failed when the server answers %i", async (status) => {
    stubFetch(new Response(JSON.stringify({ error: "nope" }), { status }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "failed" });
  });

  it("failed on an error status, even if the answer looks like a saved score", async () => {
    stubFetch(new Response(JSON.stringify(fullAnswer), { status: 500 }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "failed" });
  });

  it("failed when the server cannot be reached", async () => {
    stubFetch(new Error("network down"));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "failed" });
  });

  it.each([
    {},
    { ...fullAnswer, rank: "1" },
    { ...fullAnswer, personalBest: undefined },
    { ...fullAnswer, previousBest: undefined },
    { ...fullAnswer, previousBest: "50" },
    { ...fullAnswer, previousBest: 50.5 },
    { ...fullAnswer, pointsToNextRank: undefined },
    { ...fullAnswer, pointsToNextRank: "40" },
    { ...fullAnswer, pointsToNextRank: 1.5 },
  ])("failed when the answer has a missing or wrong field: %j", async (body) => {
    stubFetch(new Response(JSON.stringify(body), { status: 201 }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "failed" });
  });

  it("failed when the answer is not JSON", async () => {
    stubFetch(new Response("<html>oops</html>", { status: 201 }));

    expect(await submitScore({ score: 50, mode: "free" })).toEqual({ status: "failed" });
  });
});

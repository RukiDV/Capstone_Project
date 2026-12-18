import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { getTodayDate } from "../challengeHelpers.js";
import { Score } from "../models/Score.js";
import { User } from "../models/User.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../testDb.js";

beforeAll(async () => {
  await connectTestDb();
  await User.init();
});
beforeEach(() => {
  vi.stubEnv("GITHUB_CLIENT_ID", "test-id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret");
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await clearTestDb();
});
afterAll(disconnectTestDb);

const today = getTodayDate();

// Does a complete fake GitHub login and returns an agent that keeps the
// session cookie, so every request after that is "logged in".
async function loggedInAgent() {
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    url.includes("access_token")
      ? new Response(JSON.stringify({ access_token: "fake-token" }))
      : new Response(JSON.stringify({ id: 42, login: "octocat", avatar_url: "https://a/p.png" })),
  ));
  const agent = request.agent(app);
  const start = await agent.get("/api/auth/github");
  const state = new URL(start.headers.location).searchParams.get("state") ?? "";
  await agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);
  return agent;
}

// Puts a run of ANOTHER player straight into the database
async function addRun(score: number, mode: "daily" | "free" = "daily", date: string | undefined = today) {
  await Score.create({
    player: new mongoose.Types.ObjectId(),
    score,
    mode,
    date: mode === "daily" ? date : undefined,
  });
}

describe("POST /api/scores: login", () => {
  it("answers 401 with the login message and saves nothing", async () => {
    const response = await request(app).post("/api/scores").send({ score: 100, mode: "free" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Please log in to submit a score" });
    expect(await Score.countDocuments()).toBe(0);
  });
});

describe("POST /api/scores: saving", () => {
  it("saves a daily run and answers 201 with rank and personal best", async () => {
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 120, mode: "daily", date: today });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      score: 120,
      mode: "daily",
      date: today,
      rank: 1,
      personalBest: 120,
      previousBest: null,
      pointsToNextRank: null,
    });
    const saved = await Score.findOne();
    expect(saved?.score).toBe(120);
    expect(saved?.mode).toBe("daily");
    expect(saved?.date).toBe(today);
  });

  it("saves a free run without a date, even when the client sends one", async () => {
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 80, mode: "free", date: "2020-01-01" });

    expect(response.status).toBe(201);
    expect(response.body.date).toBeUndefined();
    expect((await Score.findOne())?.date).toBeUndefined();
  });

  it("takes the player from the session and ignores a player in the body", async () => {
    const agent = await loggedInAgent();
    const user = await User.findOne({ githubId: 42 });
    const someoneElse = new mongoose.Types.ObjectId().toString();

    await agent.post("/api/scores").send({ score: 50, mode: "free", player: someoneElse });

    const saved = await Score.findOne();
    expect(saved?.player.toString()).toBe(user?.id);
  });
});

describe("POST /api/scores: invalid input", () => {
  it.each([
    ["no score", { mode: "free" }, "Score must be a positive number"],
    ["score 0", { score: 0, mode: "free" }, "Score must be a positive number"],
    ["negative score", { score: -5, mode: "free" }, "Score must be a positive number"],
    ["decimal score", { score: 1.5, mode: "free" }, "Score must be a positive number"],
    ["score as text", { score: "100", mode: "free" }, "Score must be a positive number"],
    ["no mode", { score: 10 }, "Mode must be daily or free"],
    ["unknown mode", { score: 10, mode: "weekly" }, "Mode must be daily or free"],
    ["daily without date", { score: 10, mode: "daily" }, "Date must be today's challenge date (YYYY-MM-DD)"],
    ["daily with an old date", { score: 10, mode: "daily", date: "2020-01-01" }, "Date must be today's challenge date (YYYY-MM-DD)"],
  ])("answers 400 and saves nothing: %s", async (_name, body, message) => {
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: message });
    expect(await Score.countDocuments()).toBe(0);
  });

  it("answers 400 with a JSON error for broken JSON", async () => {
    const agent = await loggedInAgent();

    const response = await agent
      .post("/api/scores")
      .set("Content-Type", "application/json")
      .send('{ "score": ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Invalid JSON" });
  });

  it("answers 413 when the body is too large", async () => {
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 1, mode: "free", junk: "x".repeat(20_000) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ error: "Request body too large" });
  });
});

describe("POST /api/scores: rank and personal best", () => {
  it("keeps the best run as personal best, a worse run does not lower it", async () => {
    const agent = await loggedInAgent();

    await agent.post("/api/scores").send({ score: 50, mode: "free" });
    const response = await agent.post("/api/scores").send({ score: 30, mode: "free" });

    expect(response.body.score).toBe(30);
    expect(response.body.personalBest).toBe(50);
  });

  it("ranks behind players with a higher best score", async () => {
    await addRun(300);
    await addRun(200);
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 100, mode: "daily", date: today });

    expect(response.body.rank).toBe(3);
  });

  it("gives players with the same best score the same rank", async () => {
    await addRun(300);
    await addRun(100);
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 100, mode: "daily", date: today });

    expect(response.body.rank).toBe(2);
  });

  it("counts a player with many runs only once", async () => {
    // One player with three runs, all better than ours. Rank must be 2, not 4.
    const other = new mongoose.Types.ObjectId();
    for (const score of [300, 250, 200]) {
      await Score.create({ player: other, score, mode: "daily", date: today });
    }
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 100, mode: "daily", date: today });

    expect(response.body.rank).toBe(2);
  });

  it("does not rank behind your own better run", async () => {
    const agent = await loggedInAgent();
    await agent.post("/api/scores").send({ score: 200, mode: "free" });

    const response = await agent.post("/api/scores").send({ score: 50, mode: "free" });

    expect(response.body.rank).toBe(1);
  });

  it("keeps free play and the daily challenge apart", async () => {
    await addRun(999, "free");
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 10, mode: "daily", date: today });

    expect(response.body.rank).toBe(1);
  });

  it("ignores daily scores of other days", async () => {
    await addRun(999, "daily", "2020-01-01");
    const agent = await loggedInAgent();

    const response = await agent.post("/api/scores").send({ score: 10, mode: "daily", date: today });

    expect(response.body.rank).toBe(1);
  });
});

describe("POST /api/scores: distance to the best and to the next rank", () => {
  const send = (agent: Awaited<ReturnType<typeof loggedInAgent>>, score: number, mode: "free" | "daily" = "free") =>
    agent.post("/api/scores").send(mode === "daily" ? { score, mode, date: today } : { score, mode });

  it("has no previous best on the first run of a player", async () => {
    const agent = await loggedInAgent();

    const response = await send(agent, 50);

    expect(response.body.previousBest).toBeNull();
    expect(response.body.personalBest).toBe(50);
  });

  it("answers the best score from before the run, also when the run is a new best", async () => {
    const agent = await loggedInAgent();
    await send(agent, 50);

    const better = await send(agent, 80);
    const worse = await send(agent, 30);

    expect(better.body.previousBest).toBe(50);
    expect(better.body.personalBest).toBe(80);
    expect(worse.body.previousBest).toBe(80);
    expect(worse.body.personalBest).toBe(80);
  });

  it("keeps the previous best of free play and of each day apart", async () => {
    const agent = await loggedInAgent();
    await send(agent, 200, "free");

    const response = await send(agent, 10, "daily");

    expect(response.body.previousBest).toBeNull();
  });

  it("has no points to the next rank for the first rank", async () => {
    await addRun(50);
    const agent = await loggedInAgent();

    const response = await send(agent, 100, "daily");

    expect(response.body.rank).toBe(1);
    expect(response.body.pointsToNextRank).toBeNull();
  });

  it("answers the points to the nearest player above, not to the best player", async () => {
    await addRun(300);
    await addRun(160);
    await addRun(500);
    const agent = await loggedInAgent();

    const response = await send(agent, 100, "daily");

    expect(response.body.rank).toBe(4);
    expect(response.body.pointsToNextRank).toBe(60);
  });

  it("does not count a player with the same best score as the next rank", async () => {
    await addRun(100);
    await addRun(130);
    const agent = await loggedInAgent();

    const response = await send(agent, 100, "daily");

    expect(response.body.rank).toBe(2);
    expect(response.body.pointsToNextRank).toBe(30);
  });

  it("uses the best run of a player above, not an older worse run", async () => {
    const other = new mongoose.Types.ObjectId();
    for (const score of [300, 150]) {
      await Score.create({ player: other, score, mode: "daily", date: today });
    }
    const agent = await loggedInAgent();

    const response = await send(agent, 100, "daily");

    expect(response.body.pointsToNextRank).toBe(200);
  });

  it("measures the points from the personal best when the new run is worse", async () => {
    await addRun(300);
    const agent = await loggedInAgent();
    await send(agent, 200, "daily");

    const response = await send(agent, 50, "daily");

    expect(response.body.rank).toBe(2);
    expect(response.body.pointsToNextRank).toBe(100);
  });
});

describe("POST /api/scores: database failure", () => {
  it("answers 500 with a JSON error when saving fails", async () => {
    const agent = await loggedInAgent();
    vi.spyOn(Score, "create").mockRejectedValue(new Error("database is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await agent.post("/api/scores").send({ score: 10, mode: "free" });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Could not save the score" });
  });
});

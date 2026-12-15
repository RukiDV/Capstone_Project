import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { Score, type ScoreMode } from "../models/Score.js";
import { User } from "../models/User.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../testDb.js";

beforeAll(async () => {
  await connectTestDb();
  await User.init();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await clearTestDb();
});
afterAll(disconnectTestDb);

const DAY = "2026-12-15";
let nextGithubId = 1;

// A real player in the database
async function makePlayer(displayName: string) {
  const id = nextGithubId++;
  return User.create({ githubId: id, username: `user${id}`, displayName, avatarUrl: `https://a/${displayName}.png` });
}

// One finished run of a player. `createdAt` can be set to control who was first.
async function addRun(
  player: { id: string },
  score: number,
  mode: ScoreMode = "free",
  options: { date?: string; createdAt?: Date } = {},
) {
  await Score.create({
    player: player.id,
    score,
    mode,
    date: mode === "daily" ? (options.date ?? DAY) : undefined,
    createdAt: options.createdAt,
  });
}

const names = (body: { entries: { displayName: string }[] }) => body.entries.map((entry) => entry.displayName);

describe("GET /api/leaderboard: empty", () => {
  it.each([
    ["free", "/api/leaderboard?mode=free"],
    ["daily", `/api/leaderboard?mode=daily&date=${DAY}`],
  ])("answers 200 with an empty list when there are no %s scores", async (_name, url) => {
    const response = await request(app).get(url);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ entries: [] });
  });
});

describe("GET /api/leaderboard: free play", () => {
  it("needs no login and sends only rank, score, name and avatar", async () => {
    const ann = await makePlayer("Ann");
    await addRun(ann, 120);

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(response.status).toBe(200);
    expect(response.body.entries).toEqual([
      { rank: 1, score: 120, displayName: "Ann", avatarUrl: "https://a/Ann.png" },
    ]);
  });

  it("sorts by score, best first", async () => {
    const [ann, bob, cy] = [await makePlayer("Ann"), await makePlayer("Bob"), await makePlayer("Cy")];
    await addRun(ann, 100);
    await addRun(bob, 300);
    await addRun(cy, 200);

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(names(response.body)).toEqual(["Bob", "Cy", "Ann"]);
    expect(response.body.entries.map((entry: { rank: number }) => entry.rank)).toEqual([1, 2, 3]);
  });

  it("shows every player once, with their best run", async () => {
    const ann = await makePlayer("Ann");
    const bob = await makePlayer("Bob");
    for (const score of [100, 400, 250]) await addRun(ann, score);
    await addRun(bob, 300);

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(response.body.entries).toHaveLength(2);
    expect(response.body.entries[0]).toMatchObject({ displayName: "Ann", score: 400, rank: 1 });
    expect(response.body.entries[1]).toMatchObject({ displayName: "Bob", score: 300, rank: 2 });
  });

  it("gives players with the same best score the same rank", async () => {
    const [ann, bob, cy] = [await makePlayer("Ann"), await makePlayer("Bob"), await makePlayer("Cy")];
    await addRun(ann, 200);
    await addRun(bob, 200);
    await addRun(cy, 100);

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(response.body.entries.map((entry: { rank: number }) => entry.rank)).toEqual([1, 1, 3]);
  });

  it("lists the player who reached a tied score first on top", async () => {
    const ann = await makePlayer("Ann");
    const bob = await makePlayer("Bob");
    // Bob is added first in the database, but Ann reached the score earlier
    await addRun(bob, 200, "free", { createdAt: new Date("2026-12-15T10:00:00Z") });
    await addRun(ann, 200, "free", { createdAt: new Date("2026-12-15T09:00:00Z") });

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(names(response.body)).toEqual(["Ann", "Bob"]);
  });

  it("counts free runs of all days and ignores daily runs", async () => {
    const ann = await makePlayer("Ann");
    const bob = await makePlayer("Bob");
    await addRun(ann, 100, "free");
    await addRun(bob, 999, "daily");

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(names(response.body)).toEqual(["Ann"]);
  });
});

describe("GET /api/leaderboard: daily challenge", () => {
  it("shows only the runs of the asked day", async () => {
    const ann = await makePlayer("Ann");
    const bob = await makePlayer("Bob");
    await addRun(ann, 100, "daily", { date: DAY });
    await addRun(bob, 999, "daily", { date: "2026-12-14" });

    const response = await request(app).get(`/api/leaderboard?mode=daily&date=${DAY}`);

    expect(names(response.body)).toEqual(["Ann"]);
  });

  it("ignores free play runs", async () => {
    const ann = await makePlayer("Ann");
    await addRun(ann, 999, "free");

    const response = await request(app).get(`/api/leaderboard?mode=daily&date=${DAY}`);

    expect(response.body.entries).toEqual([]);
  });

  it("uses the best run of the day for each player", async () => {
    const ann = await makePlayer("Ann");
    await addRun(ann, 50, "daily");
    await addRun(ann, 80, "daily");

    const response = await request(app).get(`/api/leaderboard?mode=daily&date=${DAY}`);

    expect(response.body.entries).toHaveLength(1);
    expect(response.body.entries[0].score).toBe(80);
  });
});

describe("GET /api/leaderboard: limit", () => {
  it("returns only the top N", async () => {
    for (const [name, score] of [["Ann", 10], ["Bob", 30], ["Cy", 20]] as const) {
      await addRun(await makePlayer(name), score);
    }

    const response = await request(app).get("/api/leaderboard?mode=free&limit=2");

    expect(names(response.body)).toEqual(["Bob", "Cy"]);
  });

  it("uses 20 as the default limit", async () => {
    for (let i = 1; i <= 21; i++) await addRun(await makePlayer(`P${i}`), i);

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(response.body.entries).toHaveLength(20);
    expect(response.body.entries[0].score).toBe(21);
  });

  it("does not use up a place for a score whose player no longer exists", async () => {
    const ann = await makePlayer("Ann");
    await addRun(ann, 100);
    await Score.create({ player: new mongoose.Types.ObjectId(), score: 500, mode: "free" });

    const response = await request(app).get("/api/leaderboard?mode=free&limit=1");

    expect(names(response.body)).toEqual(["Ann"]);
  });
});

describe("GET /api/leaderboard: invalid input", () => {
  it.each([
    ["no mode", "/api/leaderboard", "Mode must be daily or free"],
    ["an unknown mode", "/api/leaderboard?mode=weekly", "Mode must be daily or free"],
    ["daily without a date", "/api/leaderboard?mode=daily", "Date must be in the format YYYY-MM-DD"],
    ["a wrong date format", "/api/leaderboard?mode=daily&date=15.12.2026", "Date must be in the format YYYY-MM-DD"],
    ["limit 0", "/api/leaderboard?mode=free&limit=0", "Limit must be a whole number between 1 and 100"],
    ["limit 101", "/api/leaderboard?mode=free&limit=101", "Limit must be a whole number between 1 and 100"],
    ["a limit that is text", "/api/leaderboard?mode=free&limit=abc", "Limit must be a whole number between 1 and 100"],
  ])("answers 400 for %s", async (_name, url, message) => {
    const response = await request(app).get(url);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: message });
  });
});

describe("GET /api/leaderboard: database failure", () => {
  it("answers 500 with a JSON error when the query fails", async () => {
    vi.spyOn(Score, "aggregate").mockRejectedValue(new Error("database is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await request(app).get("/api/leaderboard?mode=free");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Could not load the leaderboard" });
  });
});

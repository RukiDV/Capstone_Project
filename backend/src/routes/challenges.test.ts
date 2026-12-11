import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { getTodayDate } from "../challengeHelpers.js";
import { Challenge } from "../models/Challenge.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../testDb.js";

beforeAll(async () => {
  await connectTestDb();
  // Make sure the unique index on "date" exists before the first test
  await Challenge.init();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await clearTestDb();
});
afterAll(disconnectTestDb);

describe("GET /api/challenge/today", () => {
  it("returns today's challenge with date, seed and modifiers", async () => {
    const response = await request(app).get("/api/challenge/today");

    expect(response.status).toBe(200);
    expect(response.body.date).toBe(getTodayDate());
    expect(Number.isInteger(response.body.seed)).toBe(true);
    expect(response.body.modifiers).toEqual([]);
  });

  it("only returns the three public fields", async () => {
    const response = await request(app).get("/api/challenge/today");

    expect(Object.keys(response.body).sort()).toEqual(["date", "modifiers", "seed"]);
  });

  it("gives the same seed on every call", async () => {
    const first = await request(app).get("/api/challenge/today");
    const second = await request(app).get("/api/challenge/today");

    expect(second.body.seed).toBe(first.body.seed);
  });

  it("stores only one challenge, no matter how often it is called", async () => {
    await request(app).get("/api/challenge/today");
    await request(app).get("/api/challenge/today");
    await request(app).get("/api/challenge/today");

    expect(await Challenge.countDocuments()).toBe(1);
  });

  it("keeps an existing challenge and does not change its seed", async () => {
    await Challenge.create({ date: getTodayDate(), seed: 12345, modifiers: ["turbo"] });

    const response = await request(app).get("/api/challenge/today");

    expect(response.body.seed).toBe(12345);
    expect(response.body.modifiers).toEqual(["turbo"]);
  });

  it("gives everybody the same seed when requests arrive at the same time", async () => {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => request(app).get("/api/challenge/today")),
    );

    const statuses = new Set(responses.map((r) => r.status));
    const seeds = new Set(responses.map((r) => r.body.seed));
    expect(statuses).toEqual(new Set([200]));
    expect(seeds.size).toBe(1);
    expect(await Challenge.countDocuments()).toBe(1);
  });

  it("answers 500 with a JSON error when the database fails", async () => {
    // Pretend the database call fails, and keep the test output quiet
    vi.spyOn(Challenge, "findOneAndUpdate").mockRejectedValue(new Error("database down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await request(app).get("/api/challenge/today");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Could not load today's challenge" });
  });
});

describe("Challenge model", () => {
  it("refuses a second challenge for the same date", async () => {
    await Challenge.create({ date: "2026-12-11", seed: 1 });

    await expect(Challenge.create({ date: "2026-12-11", seed: 2 })).rejects.toThrow(/duplicate key/);
  });

  it("starts with an empty modifier list", async () => {
    const challenge = await Challenge.create({ date: "2026-12-11", seed: 1 });

    expect(challenge.modifiers).toEqual([]);
  });
});

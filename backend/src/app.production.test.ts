import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// The app reads NODE_ENV when it is loaded, so this file loads its own copy
// of the app in production mode. The other test files keep the normal one.
let app: Express;

beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SESSION_SECRET", "a-test-secret");
  vi.stubEnv("GITHUB_CLIENT_ID", "test-id");
  vi.stubEnv("MONGODB_URI", ""); // sessions stay in memory, no database needed
  app = (await import("./app.js")).app;
});
afterAll(() => {
  vi.unstubAllEnvs();
});

describe("production behind the host's proxy", () => {
  it("sends the secure session cookie when the proxy says the request was https", async () => {
    // Starting the login saves the oauth state in the session, so a cookie is sent
    const response = await request(app).get("/api/auth/github").set("X-Forwarded-Proto", "https");

    const cookie = response.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("connect.sid=");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("HttpOnly");
  });

  it("sends no session cookie when the request is not https", async () => {
    const response = await request(app).get("/api/auth/github");

    expect(response.headers["set-cookie"]).toBeUndefined();
  });
});

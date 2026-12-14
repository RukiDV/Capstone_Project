import request from "supertest";
import type { Response as SupertestResponse } from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { User } from "../models/User.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../testDb.js";

beforeAll(async () => {
  await connectTestDb();
  await User.init(); // makes sure the unique index on githubId exists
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

// Replaces GitHub: the token request and the user request get fake answers.
function fakeGithub(user = { id: 42, login: "octocat", avatar_url: "https://a/p.png" }) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    url.includes("access_token")
      ? new Response(JSON.stringify({ access_token: "fake-token" }))
      : new Response(JSON.stringify(user)),
  ));
}

type Agent = ReturnType<typeof request.agent>;

// Starts a login and returns the state that the server made
async function startLogin(agent: Agent): Promise<string> {
  const response = await agent.get("/api/auth/github");
  return new URL(response.headers.location).searchParams.get("state") ?? "";
}

// A complete login: start, then come back from "GitHub" with the right state
async function logIn(agent: Agent): Promise<SupertestResponse> {
  const state = await startLogin(agent);
  return agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);
}

describe("GET /api/auth/github", () => {
  it("redirects to GitHub with the client id and a random state", async () => {
    const response = await request(app).get("/api/auth/github");

    expect(response.status).toBe(302);
    const location = new URL(response.headers.location);
    expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(location.searchParams.get("client_id")).toBe("test-id");
    expect(location.searchParams.get("state")).toMatch(/^[0-9a-f]{32}$/);
  });

  it("makes a new state every time", async () => {
    const first = await startLogin(request.agent(app));
    const second = await startLogin(request.agent(app));

    expect(first).not.toBe(second);
  });

  it("answers 500 with a JSON error when the client id is missing", async () => {
    vi.stubEnv("GITHUB_CLIENT_ID", "");

    const response = await request(app).get("/api/auth/github");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "GitHub login is not configured" });
  });
});

describe("GET /api/auth/github/callback", () => {
  it("logs the player in, creates the user and goes to the start page", async () => {
    fakeGithub();
    const agent = request.agent(app);

    const response = await logIn(agent);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
    const user = await User.findOne({ githubId: 42 });
    expect(user?.username).toBe("octocat");
    expect(user?.displayName).toBe("octocat");
    expect(user?.avatarUrl).toBe("https://a/p.png");
    expect((await agent.get("/api/auth/me")).status).toBe(200);
  });

  it("keeps the display name and updates the rest at the next login", async () => {
    fakeGithub();
    const agent = request.agent(app);
    await logIn(agent);
    await User.updateOne({ githubId: 42 }, { displayName: "Nickname" });
    fakeGithub({ id: 42, login: "octocat-renamed", avatar_url: "https://a/new.png" });

    await logIn(agent);

    expect(await User.countDocuments()).toBe(1);
    const user = await User.findOne({ githubId: 42 });
    expect(user?.displayName).toBe("Nickname");
    expect(user?.username).toBe("octocat-renamed");
    expect(user?.avatarUrl).toBe("https://a/new.png");
  });

  it("refuses a wrong state", async () => {
    fakeGithub();
    const agent = request.agent(app);
    await startLogin(agent);

    const response = await agent.get("/api/auth/github/callback?code=the-code&state=wrong");

    expect(response.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("refuses a callback from a browser that never started a login", async () => {
    fakeGithub();

    const response = await request(app).get("/api/auth/github/callback?code=the-code&state=anything");

    expect(response.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
  });

  it("fails when the player cancelled on GitHub", async () => {
    fakeGithub();
    const agent = request.agent(app);
    const state = await startLogin(agent);

    const response = await agent.get(`/api/auth/github/callback?error=access_denied&state=${state}`);

    expect(response.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
  });

  it("uses the state only once", async () => {
    fakeGithub();
    const agent = request.agent(app);
    const state = await startLogin(agent);
    await agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);
    await agent.post("/api/auth/logout");

    const replay = await agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);

    expect(replay.headers.location).toBe("/?login=failed");
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("uses up the state even when the login fails afterwards", async () => {
    // First try: the state is right, but GitHub gives no token
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "bad_verification_code" }))));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const agent = request.agent(app);
    const state = await startLogin(agent);
    await agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);

    // Second try with the same state, now GitHub would work: still refused
    fakeGithub();
    const retry = await agent.get(`/api/auth/github/callback?code=the-code&state=${state}`);

    expect(retry.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
  });

  it("fails when GitHub does not give a token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "bad_verification_code" }))));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const agent = request.agent(app);

    const response = await logIn(agent);

    expect(response.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
  });

  it("fails when the GitHub user cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.includes("access_token")
        ? new Response(JSON.stringify({ access_token: "fake-token" }))
        : new Response("{}", { status: 401 }),
    ));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const agent = request.agent(app);

    const response = await logIn(agent);

    expect(response.headers.location).toBe("/?login=failed");
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("GET /api/auth/me", () => {
  it("answers 401 when nobody is logged in", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Login required" });
  });

  it("returns only the public fields of the logged-in player", async () => {
    fakeGithub();
    const agent = request.agent(app);
    await logIn(agent);

    const response = await agent.get("/api/auth/me");

    expect(response.status).toBe(200);
    expect(Object.keys(response.body).sort()).toEqual(["avatarUrl", "displayName", "id", "username"]);
    expect(response.body.username).toBe("octocat");
    expect(response.body.displayName).toBe("octocat");
  });

  it("answers 401 when the user of the session no longer exists", async () => {
    fakeGithub();
    const agent = request.agent(app);
    await logIn(agent);
    await User.deleteMany({});

    const response = await agent.get("/api/auth/me");

    expect(response.status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  it("logs the player out", async () => {
    fakeGithub();
    const agent = request.agent(app);
    await logIn(agent);

    const response = await agent.post("/api/auth/logout");

    expect(response.status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("works without a login too", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(204);
  });

  it("is not available as GET", async () => {
    const response = await request(app).get("/api/auth/logout");

    expect(response.status).toBe(404);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exchangeCodeForToken, fetchGithubUser } from "./github.js";

// GitHub is never called for real: fetch is replaced by a fake in every test.
function fakeFetch(body: unknown, status = 200) {
  const fake = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fake);
  return fake;
}

beforeEach(() => {
  vi.stubEnv("GITHUB_CLIENT_ID", "test-id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("exchangeCodeForToken", () => {
  it("sends the code with the client id and secret and returns the token", async () => {
    const fake = fakeFetch({ access_token: "the-token" });

    const token = await exchangeCodeForToken("the-code");

    expect(token).toBe("the-token");
    const [url, options] = fake.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://github.com/login/oauth/access_token");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body as string)).toEqual({
      client_id: "test-id",
      client_secret: "test-secret",
      code: "the-code",
    });
  });

  it("throws when GitHub answers 200 but with an error (wrong or used code)", async () => {
    fakeFetch({ error: "bad_verification_code" });

    await expect(exchangeCodeForToken("used-code")).rejects.toThrow("access token");
  });

  it("throws when GitHub answers with an error status", async () => {
    fakeFetch({}, 500);

    await expect(exchangeCodeForToken("code")).rejects.toThrow("status 500");
  });

  it("throws when the client id or secret is missing", async () => {
    vi.stubEnv("GITHUB_CLIENT_SECRET", "");
    const fake = fakeFetch({ access_token: "x" });

    await expect(exchangeCodeForToken("code")).rejects.toThrow("missing");
    expect(fake).not.toHaveBeenCalled();
  });
});

describe("fetchGithubUser", () => {
  it("sends the token as a bearer token and returns the user", async () => {
    const fake = fakeFetch({ id: 42, login: "octocat", avatar_url: "https://a/p.png", extra: "ignored" });

    const user = await fetchGithubUser("the-token");

    expect(user).toEqual({ id: 42, login: "octocat", avatar_url: "https://a/p.png" });
    const [url, options] = fake.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/user");
    const headers = options.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer the-token");
    expect(headers["User-Agent"]).toBe("PixelVault");
  });

  it("uses an empty avatar when GitHub sends none", async () => {
    fakeFetch({ id: 42, login: "octocat" });

    expect((await fetchGithubUser("t")).avatar_url).toBe("");
  });

  it("throws when GitHub answers with an error status", async () => {
    fakeFetch({ message: "Bad credentials" }, 401);

    await expect(fetchGithubUser("bad")).rejects.toThrow("status 401");
  });

  it("throws when the answer has an unexpected shape", async () => {
    fakeFetch({ id: "not-a-number", login: "octocat" });

    await expect(fetchGithubUser("t")).rejects.toThrow("unexpected user");
  });
});

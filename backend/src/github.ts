// Talks to GitHub for the login: swaps the code for a token and asks who the player is.

// The parts of the GitHub user that we use
export interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
}

// Step 1: the player allowed the login, GitHub gave us a one-time `code`.
// We send it together with our client secret and get an access token back.
// The secret is only ever sent from our server to GitHub, never to the browser.
export async function exchangeCodeForToken(code: string): Promise<string> {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is missing");
  }

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
  });
  if (!response.ok) {
    throw new Error(`GitHub token request failed with status ${response.status}`);
  }

  // GitHub answers 200 even for a wrong or used code, with { error: "..." } in the body
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || !("access_token" in data) || typeof data.access_token !== "string") {
    throw new Error("GitHub did not return an access token");
  }
  return data.access_token;
}

// Step 2: with the token we ask GitHub who the player is.
export async function fetchGithubUser(token: string): Promise<GithubUser> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      // The GitHub API refuses requests without a User-Agent
      "User-Agent": "PixelVault",
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub user request failed with status ${response.status}`);
  }

  // Never trust the shape of data from outside: check what we use
  const data: unknown = await response.json();
  if (
    typeof data !== "object" || data === null ||
    !("id" in data) || typeof data.id !== "number" ||
    !("login" in data) || typeof data.login !== "string"
  ) {
    throw new Error("GitHub returned an unexpected user");
  }
  const avatar = "avatar_url" in data && typeof data.avatar_url === "string" ? data.avatar_url : "";
  return { id: data.id, login: data.login, avatar_url: avatar };
}

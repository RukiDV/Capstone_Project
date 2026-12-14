import { randomBytes } from "node:crypto";
import { Router } from "express";
import type { Request } from "express";
import { exchangeCodeForToken, fetchGithubUser } from "../github.js";
import { User } from "../models/User.js";
import { requireAuth } from "../requireAuth.js";

export const authRouter = Router();

// express-session works with callbacks. These two helpers turn them into promises,
// so we can use await in the callback route.
function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

// GET /api/auth/github
// Step 1 of the login: send the player to GitHub to allow the login.
authRouter.get("/github", (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    res.status(500).json({ error: "GitHub login is not configured" });
    return;
  }

  // A random value that travels to GitHub and comes back in the callback.
  // We keep it in the session and compare it later, so nobody can push a
  // forged login on the player (CSRF protection).
  const state = randomBytes(16).toString("hex");
  req.session.oauthState = state;

  // No scope: GitHub then only shares the public profile (id, name, avatar)
  const params = new URLSearchParams({ client_id: clientId, state });

  // Save the session first. The redirect must not leave before the state is
  // stored, or the callback could not find it.
  req.session.save((error) => {
    if (error) {
      console.error("Could not save the session:", error);
      res.status(500).json({ error: "Could not start the login" });
      return;
    }
    res.redirect(`https://github.com/login/oauth/authorize?${params}`);
  });
});

// GET /api/auth/github/callback
// Step 2 of the login: GitHub sends the player back here with ?code=...&state=...
// Whatever goes wrong, the player is sent to the frontend with ?login=failed.
authRouter.get("/github/callback", async (req, res) => {
  const { code, state } = req.query;
  const expectedState = req.session.oauthState;
  // The state is single-use: remove it right away, whatever happens next
  delete req.session.oauthState;

  // The state must be the one we made for THIS player's browser (CSRF protection).
  // A missing code means the player cancelled on GitHub (?error=access_denied).
  if (typeof code !== "string" || typeof state !== "string" || !expectedState || state !== expectedState) {
    res.redirect("/?login=failed");
    return;
  }

  try {
    const token = await exchangeCodeForToken(code);
    const githubUser = await fetchGithubUser(token);

    // Find the player by GitHub id, or create them at the first login.
    // username and avatar are refreshed every time (they can change on GitHub).
    // displayName is only set on creation, so a later nickname is not overwritten.
    const user = await User.findOneAndUpdate(
      { githubId: githubUser.id },
      {
        $set: { username: githubUser.login, avatarUrl: githubUser.avatar_url },
        $setOnInsert: { displayName: githubUser.login },
      },
      { upsert: true, returnDocument: "after" },
    );

    // A new session id after login (protects against session fixation),
    // then remember who is logged in.
    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.redirect("/");
  } catch (error) {
    console.error("GitHub login failed:", error);
    res.redirect("/?login=failed");
  }
});

// GET /api/auth/me
// Who is logged in? The frontend calls this when the page loads.
authRouter.get("/me", requireAuth(), async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      // The session points to a user that does not exist (any more): log out
      req.session.destroy(() => {
        res.status(401).json({ error: "Login required" });
      });
      return;
    }
    res.json({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl ?? null,
    });
  } catch (error) {
    console.error("Could not load the logged-in user:", error);
    res.status(500).json({ error: "Could not load the logged-in user" });
  }
});

// POST /api/auth/logout
// POST and not GET, so another website cannot log the player out with a hidden link.
authRouter.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Could not destroy the session:", error);
      res.status(500).json({ error: "Could not log out" });
      return;
    }
    res.clearCookie("connect.sid");
    res.status(204).end();
  });
});

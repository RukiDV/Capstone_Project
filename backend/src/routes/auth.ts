import { randomBytes } from "node:crypto";
import { Router } from "express";

export const authRouter = Router();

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

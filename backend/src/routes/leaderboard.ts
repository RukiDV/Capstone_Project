import { Router } from "express";
import { getLeaderboard } from "../leaderboard.js";
import { validateLeaderboardQuery } from "../validateLeaderboardQuery.js";

export const leaderboardRouter = Router();

// GET /api/leaderboard?mode=daily&date=YYYY-MM-DD&limit=20
// GET /api/leaderboard?mode=free&limit=20
// Public: everybody can look at a leaderboard, no login needed.
// Every entry has isMe: true for the logged-in player and false for all others.
leaderboardRouter.get("/", async (req, res) => {
  const result = validateLeaderboardQuery(req.query);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  try {
    // The route stays public. If somebody is logged in, their own entry is marked.
    const entries = await getLeaderboard(result.data, req.session.userId);
    // The answer depends on the login cookie (isMe), so no shared cache may hand it to somebody else
    res.vary("Cookie");
    res.set("Cache-Control", "private, no-cache");
    // No scores yet is not an error: entries is simply an empty list
    res.json({ entries });
  } catch (error) {
    console.error("Could not load the leaderboard:", error);
    res.status(500).json({ error: "Could not load the leaderboard" });
  }
});

import { Router } from "express";
import { Score } from "../models/Score.js";
import { getTodayDate } from "../challengeHelpers.js";
import { requireAuth } from "../requireAuth.js";
import { validateScoreInput } from "../validateScore.js";

export const scoresRouter = Router();

// POST /api/scores
// Saves one finished run and answers with the player's rank, personal best, the best score before
// this run (previousBest) and the points missing to the next rank (pointsToNextRank).
scoresRouter.post(
  "/",
  requireAuth("Please log in to submit a score"),
  async (req, res) => {
    // The player comes ONLY from the session, never from the request body.
    const player = req.session.userId;
    if (!player) {
      // requireAuth already checked this, but TypeScript can't know that
      res.status(401).json({ error: "Please log in to submit a score" });
      return;
    }

    const result = validateScoreInput(req.body, getTodayDate());
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const { score, mode, date } = result.data;

    try {
      // Which scores belong to the same leaderboard? Same mode, and for the
      // daily challenge the same day. (free runs have no date.)
      const board = mode === "daily" ? { mode, date } : { mode };

      // The best score of this player BEFORE this run, so it must be read before saving.
      // null on the first run on this board.
      const earlierBestRun = await Score.findOne({ player, ...board }).sort({
        score: -1,
      });
      const previousBest = earlierBestRun?.score ?? null;

      await Score.create({ player, score, mode, date });

      // Personal best = the better one of the earlier best and this run
      const personalBest = Math.max(previousBest ?? score, score);

      // $group makes one row per player with their best score, so a player
      // with many runs only counts once. Only players with a higher best are
      // kept (players with the same best share a rank). The last $group counts
      // them and finds the lowest of those bests: the player just above us.
      const above = await Score.aggregate<{ count: number; nearest: number }>([
        { $match: board },
        { $group: { _id: "$player", best: { $max: "$score" } } },
        { $match: { best: { $gt: personalBest } } },
        { $group: { _id: null, count: { $sum: 1 }, nearest: { $min: "$best" } } },
      ]);
      // Rank = 1 + number of OTHER players whose best score is higher
      const rank = (above[0]?.count ?? 0) + 1;
      // Points we need to reach the next rank, null when we are already first
      const pointsToNextRank = above[0] ? above[0].nearest - personalBest : null;

      res.status(201).json({ score, mode, date, rank, personalBest, previousBest, pointsToNextRank });
    } catch (error) {
      console.error("Could not save the score:", error);
      res.status(500).json({ error: "Could not save the score" });
    }
  },
);

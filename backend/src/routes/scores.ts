import { Router } from "express";
import { Score } from "../models/Score.js";
import { getTodayDate } from "../challengeHelpers.js";
import { requireAuth } from "../requireAuth.js";
import { validateScoreInput } from "../validateScore.js";

export const scoresRouter = Router();

// POST /api/scores
// Saves one finished run and answers with the player's rank and personal best.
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
      await Score.create({ player, score, mode, date });

      // Which scores belong to the same leaderboard? Same mode, and for the
      // daily challenge the same day. (free runs have no date.)
      const board = mode === "daily" ? { mode, date } : { mode };

      // Personal best = this player's highest score on this board
      const bestRun = await Score.findOne({ player, ...board }).sort({
        score: -1,
      });
      const personalBest = bestRun?.score ?? score;

      // Rank = 1 + number of OTHER players whose best score is higher.
      // $group makes one row per player with their best score, so a player
      // with many runs only counts once. Players with the same best share
      // a rank.
      const better = await Score.aggregate<{ count: number }>([
        { $match: board },
        { $group: { _id: "$player", best: { $max: "$score" } } },
        { $match: { best: { $gt: personalBest } } },
        { $count: "count" },
      ]);
      const rank = (better[0]?.count ?? 0) + 1;

      res.status(201).json({ score, mode, date, rank, personalBest });
    } catch (error) {
      console.error("Could not save the score:", error);
      res.status(500).json({ error: "Could not save the score" });
    }
  },
);

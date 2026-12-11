import { Router } from "express";
import { Challenge } from "../models/Challenge.js";
import { generateSeed, getTodayDate } from "../challengeHelpers.js";

export const challengeRouter = Router();

// GET /api/challenge/today
// Returns today's challenge. The first request of the day creates it,
// every later request gets the same one.
challengeRouter.get("/today", async (_req, res) => {
  try {
    const date = getTodayDate();

    // "Find or create" as one single step in the database (upsert).
    // $setOnInsert only applies when the document is created, so the seed
    // of an existing challenge never changes.
    const challenge = await Challenge.findOneAndUpdate(
      { date },
      { $setOnInsert: { seed: generateSeed(), modifiers: [] } },
      { upsert: true, returnDocument: "after" },
    );

    res.json({
      date: challenge.date,
      seed: challenge.seed,
      modifiers: challenge.modifiers,
    });
  } catch (error) {
    console.error("Could not load today's challenge:", error);
    res.status(500).json({ error: "Could not load today's challenge" });
  }
});

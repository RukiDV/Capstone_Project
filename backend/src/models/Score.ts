import { Schema, model } from "mongoose";

export const SCORE_MODES = ["daily", "free"] as const;
export type ScoreMode = (typeof SCORE_MODES)[number]; // "daily" | "free"

// One document per submitted run. Every run is stored, the leaderboard
// picks the best score of each player later.
const scoreSchema = new Schema(
  {
    // Who played: the id of a User. It always comes from the session.
    // We store the id and not the name, so a renamed player is shown with
    // the new name on all their old scores.
    player: { type: Schema.Types.ObjectId, ref: "User", required: true },
    score: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: "Score must be a whole number" },
    },
    // "daily" (the challenge of one day) or "free" (free play)
    mode: { type: String, enum: SCORE_MODES, required: true },
    // The challenge day as "YYYY-MM-DD" (UTC). Only for daily runs, so it is optional.
    date: { type: String },
  },
  { timestamps: true },
);

// The leaderboards ask for "all scores of one mode (and day), best first".
// This index makes that fast.
scoreSchema.index({ mode: 1, date: 1, score: -1 });

export const Score = model("Score", scoreSchema);

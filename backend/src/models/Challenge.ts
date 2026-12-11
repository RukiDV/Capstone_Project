import { Schema, model } from "mongoose";

// One document per day: the daily challenge that is the same for every player.
const challengeSchema = new Schema(
  {
    // The day in UTC as "YYYY-MM-DD"
    // unique: true creates a unique index, so the database itself refuses a
    // second challenge for the same day (protects against two requests at once).
    date: { type: String, required: true, unique: true },
    // The seed for the seeded random generator (a 32-bit whole number)
    seed: { type: Number, required: true },
    // The modifier of the day. Empty for now.
    modifiers: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const Challenge = model("Challenge", challengeSchema);

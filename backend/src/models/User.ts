import { Schema, model } from "mongoose";

// One document per player who has logged in with GitHub.
const userSchema = new Schema(
  {
    // GitHub's own id for the account. It never changes, even if the player
    // renames their account, so this is how we recognize a returning player.
    // unique: true makes the database refuse a second user with the same id.
    githubId: { type: Number, required: true, unique: true },
    // The GitHub login name (can change on GitHub, so we update it at every login)
    username: { type: String, required: true },
    // Link to the profile picture, optional
    avatarUrl: { type: String },
    // The name shown on the leaderboard. It starts as the username.
    // Kept apart from `username` so nicknames can be added later (#38).
    displayName: { type: String, required: true },
  },
  { timestamps: true },
);

export const User = model("User", userSchema);

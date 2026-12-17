import { Types } from "mongoose";
import { Score } from "./models/Score.js";
import { User } from "./models/User.js";
import type { LeaderboardInput } from "./validateLeaderboardQuery.js";

export interface LeaderboardRow {
  score: number;
  displayName: string;
  avatarUrl: string;
  isMe: boolean; // true for the entry of the player who asks (never an id, only this yes or no)
}

export type LeaderboardEntry = LeaderboardRow & { rank: number };

// Adds the rank to rows that are already sorted, best first.
// Same score = same rank, the next different score gets its position,
// so the ranks look like 1, 2, 2, 4.
export function addRanks<T extends { score: number }>(rows: T[]): (T & { rank: number })[] {
  const ranked: (T & { rank: number })[] = [];

  rows.forEach((row, index) => {
    const previous = ranked[index - 1];
    const rank = previous && previous.score === row.score ? previous.rank : index + 1;
    ranked.push({ ...row, rank });
  });

  return ranked;
}

// The best score of every player on one board, best first, cut to the top N.
// `userId` is the player who asks (from the session), or nothing when nobody is logged in.
export async function getLeaderboard(
  { mode, date, limit }: LeaderboardInput,
  userId?: string,
): Promise<LeaderboardEntry[]> {
  // Same board as in POST /scores: same mode, and for daily the same date
  const board = mode === "daily" ? { mode, date } : { mode };
  // The text id from the session as a database id. Without a (valid) id nobody is "me".
  const me = userId && Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : null;

  const rows = await Score.aggregate<LeaderboardRow>([
    // 1. Only the runs of this board
    { $match: board },
    // 2. Best score first, and for the same score the earlier run first.
    //    This happens BEFORE the group, so the first run of each player is
    //    their best one.
    { $sort: { score: -1, createdAt: 1 } },
    // 3. One row per player: the best score and when it was reached
    { $group: { _id: "$player", best: { $first: "$score" }, reachedAt: { $first: "$createdAt" } } },
    // 4. $group does not keep the order, so sort again
    { $sort: { best: -1, reachedAt: 1 } },
    // 5. Join the players: after the group, _id is the player id.
    //    "from" is the collection name of the User model.
    { $lookup: { from: User.collection.name, localField: "_id", foreignField: "_id", as: "user" } },
    // 6. "user" is a list with one player, turn it into a single object.
    //    A player who no longer exists is dropped here.
    { $unwind: "$user" },
    // 7. Only the top N. This comes AFTER the join on purpose: a score of a
    //    deleted player must not use up one of the places.
    { $limit: limit },
    // 8. Only send what the frontend needs, no ids or other private fields.
    //    isMe is the only thing we say about the id: is it the id of the player who asks?
    //    ($eq gives true or false, and is always false when `me` is null)
    {
      $project: {
        _id: 0,
        score: "$best",
        displayName: "$user.displayName",
        avatarUrl: "$user.avatarUrl",
        isMe: { $eq: ["$_id", me] },
      },
    },
  ]);

  return addRanks(rows);
}

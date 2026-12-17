import type { LeaderboardEntry } from "../hooks/useLeaderboard";
import "./LeaderboardTable.css";

interface LeaderboardTableProps {
  // The name of the board, read out by screen readers (the visible heading is on the page)
  readonly label: string;
  readonly entries: readonly LeaderboardEntry[];
}

// Scores look like on an arcade machine: 540 becomes 000540
function formatScore(score: number): string {
  return String(score).padStart(6, "0");
}

export function LeaderboardTable({ label, entries }: LeaderboardTableProps) {
  return (
    <table className="leaderboard-table" aria-label={label}>
      {/* The column names are only for screen readers, the design shows no header row */}
      <thead className="leaderboard-table-head">
        <tr>
          <th scope="col">Rank</th>
          <th scope="col">Player</th>
          <th scope="col">Score</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          // Rank and name alone are not unique (shared ranks, same display names), the avatar belongs to one account
          <tr
            key={`${entry.rank}-${entry.displayName}-${entry.avatarUrl}`}
            className={entry.isMe ? "leaderboard-row leaderboard-row--me" : "leaderboard-row"}
            aria-current={entry.isMe ? "true" : undefined}
          >
            <td className={entry.rank === 1 ? "leaderboard-rank leaderboard-rank--first" : "leaderboard-rank"}>
              #{entry.rank}
            </td>
            <td className="leaderboard-name">
              {entry.displayName}
              {entry.isMe && (
                <span className="leaderboard-you">
                  <span aria-hidden="true">&larr; </span>you
                </span>
              )}
            </td>
            <td className="leaderboard-score">{formatScore(entry.score)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

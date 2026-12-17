import { BackToLobbyLink } from "../components/BackToLobbyLink";
import { LeaderboardBoard } from "../components/LeaderboardBoard";
import { useLeaderboard } from "../hooks/useLeaderboard";
import { useTodayChallenge } from "../hooks/useTodayChallenge";
import "./LeaderboardsPage.css";

const DAILY_TITLE = "Daily challenge - today";
const FREE_TITLE = "All-time (free play)";

// The all-time board of free play
function FreeBoard() {
  const state = useLeaderboard({ mode: "free" });
  return <LeaderboardBoard title={FREE_TITLE} state={state} />;
}

// The daily board of one day. It is a component of its own, because the hook needs the date
// and a hook cannot be called before the date is known.
function DailyBoardOfDay({ date }: { readonly date: string }) {
  const state = useLeaderboard({ mode: "daily", date });
  return <LeaderboardBoard title={DAILY_TITLE} state={state} />;
}

// "Today" is the day of today's challenge from the server, so the board and the game agree on the day.
// If the challenge cannot be loaded, only this board shows the error, the all-time board still works.
function DailyBoard() {
  const challenge = useTodayChallenge();

  if (challenge.status === "loading") return <LeaderboardBoard title={DAILY_TITLE} state={{ status: "loading" }} />;
  if (challenge.status === "error") return <LeaderboardBoard title={DAILY_TITLE} state={{ status: "error" }} />;
  // key: a new date starts a fresh board (loading again) instead of showing the old one
  return <DailyBoardOfDay key={challenge.date} date={challenge.date} />;
}

export function LeaderboardsPage() {
  return (
    <section className="leaderboards">
      <BackToLobbyLink />
      <header className="leaderboards-header">
        <h2>Leaderboard</h2>
        <div className="leaderboards-filter">
          {/* "Everyone" is the only filter for now. The dashed button is the place for #33. */}
          <button type="button" className="leaderboards-filter-button leaderboards-filter-button--active" aria-pressed="true">
            Everyone
          </button>
          <button type="button" className="leaderboards-filter-button leaderboards-filter-button--later" disabled>
            Friends only
          </button>
          <span className="leaderboards-filter-note">friends filter comes later</span>
        </div>
      </header>

      <div className="leaderboards-boards">
        <DailyBoard />
        <FreeBoard />
      </div>
    </section>
  );
}

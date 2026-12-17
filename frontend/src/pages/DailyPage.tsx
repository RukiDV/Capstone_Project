import { Link } from "react-router";
import { BackToLobbyLink } from "../components/BackToLobbyLink";
import { CHALLENGE_ERROR_MESSAGE, useTodayChallenge } from "../hooks/useTodayChallenge";
import { PlayPage } from "./PlayPage";
import "./DailyPage.css";

// The page for /play/daily. It loads today's challenge first and only then shows the game.
// This is a page of its own (and not part of PlayPage), because free play does not need the challenge
// and a hook cannot be called "only sometimes".
export function DailyPage() {
  const challenge = useTodayChallenge();

  if (challenge.status === "loading") {
    return (
      <section>
        <BackToLobbyLink />
        <p className="mode-label">Daily challenge</p>
        <output>Loading today's challenge...</output>
      </section>
    );
  }

  if (challenge.status === "error") {
    return (
      <section>
        <BackToLobbyLink />
        <p className="mode-label">Daily challenge</p>
        <p className="daily-error" role="alert">
          {CHALLENGE_ERROR_MESSAGE}
        </p>
        <Link to="/play/free">Go to free play</Link>
      </section>
    );
  }

  // The challenge is loaded: the game starts every run with its seed and modifiers
  return <PlayPage mode="daily" challenge={challenge} />;
}

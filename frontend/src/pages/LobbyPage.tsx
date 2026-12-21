import { Link } from "react-router";
import { playClickSound } from "../audio/sounds";
import { ComingSoonCabinet } from "../components/ComingSoonCabinet";
import { GameCabinet } from "../components/GameCabinet";
import { CHALLENGE_ERROR_MESSAGE, useTodayChallenge } from "../hooks/useTodayChallenge";
import "./LobbyPage.css";

export function LobbyPage() {
  const challenge = useTodayChallenge();

  return (
    <section>
      <div className="lobby-cabinets">
        <ComingSoonCabinet />
        <GameCabinet title="Pixel Viper" subtitle="Snake-style">
          <Link className="cabinet-button cabinet-button--free" to="/play/free" onClick={playClickSound}>
            Free play
          </Link>
          {challenge.status === "error" ? (
            <p className="cabinet-error" role="alert">
              {CHALLENGE_ERROR_MESSAGE}
            </p>
          ) : (
            <Link className="cabinet-button cabinet-button--daily" to="/play/daily" onClick={playClickSound}>
              Daily challenge
              <small>{challenge.status === "ready" ? challenge.date : "Loading..."}</small>
            </Link>
          )}
        </GameCabinet>
        <ComingSoonCabinet />
      </div>
      <nav className="lobby-footer">
        <Link to="/leaderboards" onClick={playClickSound}>Leaderboards &rarr;</Link>
      </nav>
    </section>
  );
}

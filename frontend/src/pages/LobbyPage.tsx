import { Link } from "react-router";
import { ComingSoonCabinet } from "../components/ComingSoonCabinet";
import { GameCabinet } from "../components/GameCabinet";
import { useTodayChallenge } from "../hooks/useTodayChallenge";
import "./LobbyPage.css";

export function LobbyPage() {
  const challenge = useTodayChallenge();

  return (
    <section>
      <div className="lobby-cabinets">
        <ComingSoonCabinet />
        <GameCabinet title="Pixel Viper" subtitle="Snake-style">
          <Link className="cabinet-button cabinet-button--free" to="/play/free">
            Free play
          </Link>
          {challenge.status === "error" ? (
            <p className="cabinet-error" role="alert">
              Today's challenge is not available right now. Try free play instead.
            </p>
          ) : (
            <Link className="cabinet-button cabinet-button--daily" to="/play/daily">
              Daily challenge
              <small>{challenge.status === "ready" ? challenge.date : "Loading..."}</small>
            </Link>
          )}
        </GameCabinet>
        <ComingSoonCabinet />
      </div>
      <nav className="lobby-footer">
        <Link to="/leaderboards">Leaderboards &rarr;</Link>
      </nav>
    </section>
  );
}

import { Link } from "react-router";
import { GameCabinet } from "../components/GameCabinet";

export function LobbyPage() {
  return (
    <section>
      <GameCabinet title="Pixel Viper" subtitle="Snake-style">
        <Link className="cabinet-button cabinet-button--free" to="/play/free">
          Free play
        </Link>
        <Link className="cabinet-button cabinet-button--daily" to="/play/daily">
          Daily challenge
        </Link>
      </GameCabinet>
    </section>
  );
}

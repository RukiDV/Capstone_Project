import { Link } from "react-router";
import { ComingSoonCabinet } from "../components/ComingSoonCabinet";
import { GameCabinet } from "../components/GameCabinet";
import "./LobbyPage.css";

export function LobbyPage() {
  return (
    <section className="lobby-cabinets">
      <ComingSoonCabinet />
      <GameCabinet title="Pixel Viper" subtitle="Snake-style">
        <Link className="cabinet-button cabinet-button--free" to="/play/free">
          Free play
        </Link>
        <Link className="cabinet-button cabinet-button--daily" to="/play/daily">
          Daily challenge
        </Link>
      </GameCabinet>
      <ComingSoonCabinet />
    </section>
  );
}

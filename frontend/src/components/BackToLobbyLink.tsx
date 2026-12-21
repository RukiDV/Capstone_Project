import { Link } from "react-router";
import { playClickSound } from "../audio/sounds";
import "./BackToLobbyLink.css";

export function BackToLobbyLink() {
  return (
    <Link className="back-link" to="/" onClick={playClickSound}>
      &larr; Back to lobby
    </Link>
  );
}

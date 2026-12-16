import { Link } from "react-router";
import "./BackToLobbyLink.css";

export function BackToLobbyLink() {
  return (
    <Link className="back-link" to="/">
      &larr; Back to lobby
    </Link>
  );
}

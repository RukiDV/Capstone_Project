import { Link } from "react-router";

export function LobbyPage() {
  return (
    <section>
      <h2>Arcade lobby</h2>
      <Link to="/play/free">Free play</Link>
    </section>
  );
}

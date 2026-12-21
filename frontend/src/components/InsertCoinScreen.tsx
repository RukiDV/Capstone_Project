import "./InsertCoinScreen.css";

interface InsertCoinScreenProps {
  readonly onStart: () => void;
}

// The first screen of a visit, like an arcade machine waiting for a player.
export function InsertCoinScreen({ onStart }: InsertCoinScreenProps) {
  return (
    <section className="insert-coin">
      <p className="insert-coin-blink">Insert coin</p>
      <button className="insert-coin-start" onClick={onStart}>
        Press start
      </button>
    </section>
  );
}

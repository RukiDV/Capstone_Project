import "./Logo.css";

// compact: a smaller sign for the game pages, so the board has the room it needs.
export function Logo({ compact = false }: { readonly compact?: boolean }) {
  return (
    <h1 className={compact ? "logo logo--compact" : "logo"} aria-label="PixelVault">
      <span className="logo-pixel" aria-hidden="true">
        {[..."Pixel"].map((letter, index) => (
          // The list never changes, so the position is a safe key
          <span key={index}>{letter}</span>
        ))}
      </span>
      <span className="logo-vault" aria-hidden="true">
        Vault
      </span>
    </h1>
  );
}

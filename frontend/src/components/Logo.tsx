import "./Logo.css";

export function Logo() {
  return (
    <h1 className="logo" aria-label="PixelVault">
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

import { useStoredFlag } from "../hooks/useStoredFlag";
import "./CrtEffect.css";

// The CRT look: thin dark lines over the whole page, and a button to switch them off.
// The setting is remembered by the browser. The lines are off by default.
export function CrtEffect() {
  const [on, toggle] = useStoredFlag("pixelvault.scanlines", false);

  return (
    <>
      {/* aria-hidden: it is only decoration, screen readers skip it */}
      {on && <div className="crt-overlay" aria-hidden="true" />}
      <button className="app-bar-toggle" aria-pressed={on} onClick={toggle}>
        Scanlines<span aria-hidden="true">: {on ? "on" : "off"}</span>
      </button>
    </>
  );
}

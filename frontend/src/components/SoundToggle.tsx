import { useEffect } from "react";
import { setMuted } from "../audio/sounds";
import { useStoredFlag } from "../hooks/useStoredFlag";

// The mute button. Its name for screen readers is just "Sound", the state comes from aria-pressed;
// the visible ": on" or ": off" is only for the eyes, so the two do not contradict each other.
//  The setting is remembered by the browser. The sound is on by default.
export function SoundToggle() {
  const [on, toggle] = useStoredFlag("pixelvault.sound", true);

  // Tells the sound system about the setting at the start and after every click
  useEffect(() => {
    setMuted(!on);
  }, [on]);

  return (
    <button className="app-bar-toggle" aria-pressed={on} onClick={toggle}>
      Sound<span aria-hidden="true">: {on ? "on" : "off"}</span>
    </button>
  );
}

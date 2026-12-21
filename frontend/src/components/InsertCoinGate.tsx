import { useState } from "react";
import type { ReactNode } from "react";
import { initAudio, playCoinSound } from "../audio/sounds";
import { hasStarted, markStarted } from "../startScreen";
import { InsertCoinScreen } from "./InsertCoinScreen";

// Shows the "Insert coin" screen first. After "Press start" it shows its children (the lobby).
export function InsertCoinGate({ children }: { readonly children: ReactNode }) {
  // Read once when the gate appears: a tab that already started goes straight to the lobby
  const [started, setStarted] = useState(hasStarted);

  if (!started) {
    return (
      <InsertCoinScreen
        onStart={() => {
          markStarted();
          initAudio(); // the click on "Press start" is the first one, so the browser now allows sound
          playCoinSound();
          setStarted(true);
        }}
      />
    );
  }

  return <>{children}</>;
}

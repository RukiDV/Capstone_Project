import { useState } from "react";
import type { ReactNode } from "react";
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
          setStarted(true);
        }}
      />
    );
  }

  return <>{children}</>;
}

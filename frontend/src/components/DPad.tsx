import type { Direction } from "../engine/game";
import "./DPad.css";

interface DPadProps {
  readonly onSteer: (direction: Direction) => void;
}

// The symbol is only decoration, the label is what a screen reader says
const BUTTONS: ReadonlyArray<{ direction: Direction; label: string; symbol: string }> = [
  { direction: "up", label: "Up", symbol: "▲" },
  { direction: "left", label: "Left", symbol: "◀" },
  { direction: "right", label: "Right", symbol: "▶" },
  { direction: "down", label: "Down", symbol: "▼" },
];

// Four arrow buttons in a cross, like the pad of a game console. Hidden unless the device has a touch screen (see DPad.css).
export function DPad({ onSteer }: DPadProps) {
  return (
    <div className="dpad" role="group" aria-label="Steering">
      {BUTTONS.map(({ direction, label, symbol }) => (
        <button
          key={direction}
          type="button"
          className={`dpad-button dpad-button--${direction}`}
          aria-label={label}
          // Steer the moment the finger touches down, a "click" only comes when it lifts
          onPointerDown={() => onSteer(direction)}
          // A click with detail 0 comes from the keyboard (Enter or Space), a real press has detail 1 or more
          // and was already handled by pointerdown. So every kind of input steers exactly once.
          onClick={(event) => {
            if (event.detail === 0) onSteer(direction);
          }}
        >
          <span aria-hidden="true">{symbol}</span>
        </button>
      ))}
    </div>
  );
}

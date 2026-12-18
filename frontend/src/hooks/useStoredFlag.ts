import { useState } from "react";

// An on/off setting that the browser remembers (for example the scanlines).
// localStorage keeps it after the tab is closed. It can throw (blocked storage), so both calls are guarded.
function readFlag(key: string, defaultValue: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    if (stored === "on") return true;
    if (stored === "off") return false;
  } catch {
    // blocked storage: use the default
  }
  return defaultValue;
}

function writeFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? "on" : "off");
  } catch {
    // the setting then only lasts until the page is closed
  }
}

export function useStoredFlag(key: string, defaultValue: boolean): [boolean, () => void] {
  // A function as start value: it is read from the storage once, not on every render
  const [value, setValue] = useState(() => readFlag(key, defaultValue));

  function toggle() {
    const next = !value;
    setValue(next);
    writeFlag(key, next);
  }

  return [value, toggle];
}

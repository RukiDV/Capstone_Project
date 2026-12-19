// Remembers that the player already pressed "Press start" in this browser tab,
// so the "Insert coin" screen shows once per tab and not every time the lobby opens.
// sessionStorage is gone when the tab closes. It can throw (blocked storage), so both calls are guarded.
const STORAGE_KEY = "pixelvault.started";

export function hasStarted(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "yes";
  } catch {
    return false;
  }
}

export function markStarted(): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, "yes");
  } catch {
    // the screen then shows again the next time the lobby opens
  }
}

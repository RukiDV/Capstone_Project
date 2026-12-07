// Modifier system: a modifier is a small rule twist for one game (e.g. "turbo").
// Instead of every game knowing every modifier, the list of modifiers is turned
// into plain settings here. The game only reads the settings.

// The settings a game reads. Modifiers change these values, the game never
// needs to know which modifier caused a change.
export interface GameSettings {
  speedMultiplier: number;   // 1 = normal speed, 2 = twice as fast
  mirrorControls: boolean;   // true = left and right are swapped
}

export const defaultSettings: GameSettings = {
  speedMultiplier: 1,
  mirrorControls: false,
};

// A modifier takes the current settings and returns changed settings.
type ModifierEffect = (settings: GameSettings) => GameSettings;

// All modifiers we know. The key is the name that start() receives.
const modifierEffects: Record<string, ModifierEffect> = {
  // Turbo: the snake moves twice as fast
  turbo: (settings) => {
    return {...settings, speedMultiplier: 2};
  },
  // Mirror: left and right are swapped
  mirror: (settings) => {
    return {...settings, mirrorControls: true};
  },
};

// Turns a list of modifier names into the final settings for a game.
// Modifiers are applied in the order of the list, so they can be combined.
export function resolveModifiers(names: string[]): GameSettings {
  let result = { ...defaultSettings };
  for (const name of names) {
    // Unknown names are skipped
    if (!Object.hasOwn(modifierEffects, name)) {
      continue;
    }
    result = modifierEffects[name](result);
  }
  return result;
}

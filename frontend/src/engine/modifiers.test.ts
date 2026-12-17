import { describe, it, expect } from "vitest";
import { defaultSettings, parseModifiers, resolveModifiers } from "./modifiers";

describe("resolveModifiers", () => {
  it("returns the default settings when there are no modifiers", () => {
    expect(resolveModifiers([])).toEqual(defaultSettings);
  });

  it("turbo makes the game twice as fast", () => {
    const settings = resolveModifiers(["turbo"]);

    expect(settings.speedMultiplier).toBe(2);
    // everything else stays at its default
    expect(settings.mirrorControls).toBe(false);
  });

  it("mirror swaps the controls", () => {
    const settings = resolveModifiers(["mirror"]);

    expect(settings.mirrorControls).toBe(true);
    expect(settings.speedMultiplier).toBe(1);
  });

  it("combines several modifiers", () => {
    const settings = resolveModifiers(["turbo", "mirror"]);

    expect(settings).toEqual({ speedMultiplier: 2, mirrorControls: true });
  });

  it("gives the same result no matter in which order they are listed", () => {
    expect(resolveModifiers(["mirror", "turbo"])).toEqual(
      resolveModifiers(["turbo", "mirror"]),
    );
  });

  it("ignores unknown modifiers", () => {
    expect(resolveModifiers(["banana"])).toEqual(defaultSettings);
  });

  it("ignores unknown modifiers but still applies the known ones", () => {
    const settings = resolveModifiers(["banana", "turbo"]);

    expect(settings.speedMultiplier).toBe(2);
  });

  it("is not tricked by names every object has, like toString", () => {
    const settings = resolveModifiers(["toString", "constructor", "__proto__"]);

    expect(settings).toEqual(defaultSettings);
  });

  it("does not change defaultSettings", () => {
    const settings = resolveModifiers(["turbo", "mirror"]);
    settings.speedMultiplier = 99; // even if a caller edits the result ...

    // ... the defaults must stay untouched for the next game
    expect(defaultSettings).toEqual({ speedMultiplier: 1, mirrorControls: false });
    expect(resolveModifiers([])).toEqual(defaultSettings);
  });
});

describe("parseModifiers", () => {
  it("keeps the known modifiers in their order", () => {
    expect(parseModifiers(["mirror", "turbo"])).toEqual(["mirror", "turbo"]);
  });

  it("drops names that are not modifiers", () => {
    expect(parseModifiers(["turbo", "bogus", "toString", "mirror"])).toEqual(["turbo", "mirror"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(parseModifiers([])).toEqual([]);
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A fake sound system that only counts what is created. Every tone is one oscillator.
function fakeAudioContext(state: "running" | "suspended" = "running") {
  const oscillators: { start: ReturnType<typeof vi.fn>; type: string }[] = [];
  const resume = vi.fn();
  const suspend = vi.fn();
  class FakeAudioContext {
    state = state;
    currentTime = 0;
    destination = {};
    resume = resume;
    suspend = suspend;
    createOscillator() {
      const oscillator = {
        type: "",
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(oscillator);
      return oscillator;
    }
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() };
    }
  }
  vi.stubGlobal("AudioContext", FakeAudioContext);
  return { oscillators, resume, suspend };
}

// The sound system is created once per module, so every test loads a fresh copy of the module
async function loadSounds() {
  vi.resetModules();
  return import("./sounds");
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe("sound effects", () => {
  it.each([
    ["playEatSound", 1],
    ["playClickSound", 1],
    ["playCoinSound", 2],
    ["playStartSound", 4],
    ["playNewBestSound", 4],
    ["playGameOverSound", 4],
  ] as const)("%s plays %i tone(s)", async (name, tones) => {
    const { oscillators } = fakeAudioContext();
    const sounds = await loadSounds();

    sounds[name]();

    expect(oscillators).toHaveLength(tones);
    expect(oscillators.every((oscillator) => oscillator.type === "square")).toBe(true);
    expect(oscillators.every((oscillator) => oscillator.start.mock.calls.length === 1)).toBe(true);
  });

  it("creates no tone while muted, and plays again after unmuting", async () => {
    const { oscillators } = fakeAudioContext();
    const sounds = await loadSounds();

    sounds.setMuted(true);
    sounds.playEatSound();
    sounds.playGameOverSound();
    expect(oscillators).toHaveLength(0);

    sounds.setMuted(false);
    sounds.playEatSound();
    expect(oscillators).toHaveLength(1);
  });

  it("stops the sound that is already playing when muted, and resumes it when unmuted", async () => {
    const { suspend, resume } = fakeAudioContext();
    const sounds = await loadSounds();
    sounds.playClickSound(); // this creates the sound system

    sounds.setMuted(true);
    expect(suspend).toHaveBeenCalledTimes(1);

    sounds.setMuted(false);
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("does not create the sound system just to mute or unmute it", async () => {
    const { suspend, resume } = fakeAudioContext();
    const sounds = await loadSounds();

    sounds.setMuted(true);
    sounds.setMuted(false);

    expect(suspend).not.toHaveBeenCalled();
    expect(resume).not.toHaveBeenCalled();
  });

  it("does not wake up a suspended sound system while muted", async () => {
    const { resume } = fakeAudioContext("suspended");
    const sounds = await loadSounds();
    sounds.setMuted(true);

    sounds.initAudio();

    expect(resume).not.toHaveBeenCalled();
  });

  it("stays silent and does not crash when the browser has no Web Audio", async () => {
    const sounds = await loadSounds();

    expect(() => {
      sounds.initAudio();
      sounds.playClickSound();
      sounds.playGameOverSound();
    }).not.toThrow();
  });

  it("stays silent and does not crash when the sound system cannot be created", async () => {
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          throw new Error("not allowed");
        }
      },
    );
    const sounds = await loadSounds();

    expect(() => sounds.playCoinSound()).not.toThrow();
  });

  it("wakes up a suspended sound system, and leaves a running one alone", async () => {
    const suspended = fakeAudioContext("suspended");
    (await loadSounds()).initAudio();
    expect(suspended.resume).toHaveBeenCalledTimes(1);

    const running = fakeAudioContext("running");
    (await loadSounds()).initAudio();
    expect(running.resume).not.toHaveBeenCalled();
  });
});

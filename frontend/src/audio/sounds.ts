// Retro sound effects for the whole app, generated with the Web Audio API (no audio files).

// One shared sound system for the whole app, created the first time it is needed
let audioContext: AudioContext | null = null;

// The mute switch. While it is on, no tone is created at all.
// It lives here and not in React, because the game (no React) plays sounds too.
let muted = false;

// Muting also stops what is already playing (the fanfares last up to 0.7 seconds): a suspended sound system is silent.
// Unmuting resumes it. This is called after a click, so the browser allows it.
export function setMuted(value: boolean): void {
  muted = value;
  if (!audioContext) return; // nothing was played yet, there is nothing to stop
  if (value) void audioContext.suspend();
  else void audioContext.resume();
}

// Returns null when the browser has no Web Audio (or refuses to create it): then the app stays silent, it never crashes.
function getContext(): AudioContext | null {
  if (audioContext) return audioContext;
  if (typeof AudioContext === "undefined") return null;
  try {
    audioContext = new AudioContext();
  } catch {
    return null;
  }
  return audioContext;
}

// Call this after a click. Browsers only allow sound after the user has interacted with the page,
// until then the context is "suspended".
export function initAudio(): void {
  if (muted) return; // a muted player must not wake the sound system up again
  const context = getContext();
  if (context?.state === "suspended") {
    void context.resume();
  }
}

// A tone has a pitch at the beginning and end, how long it lasts, its wave shape ("square", "sawtooth") and its volume
function playTone(startHz: number, endHz: number, seconds: number, type: OscillatorType, volume: number, delay = 0): void {
  if (muted) return;
  const context = getContext();
  if (!context) return;
  const now = context.currentTime + delay; // audio clock in seconds

  const oscillator = context.createOscillator();
  const gain = context.createGain(); // volume knob

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(startHz, now);
  oscillator.frequency.exponentialRampToValueAtTime(endHz, now + seconds);

  // Start at the given volume and fade to almost silence, so there is no click at the end
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);

  oscillator.connect(gain);
  gain.connect(context.destination); // context.destination = the speakers

  oscillator.start(now);
  oscillator.stop(now + seconds);
}

// In the game
export function playEatSound(): void {
  playTone(300, 600, 0.1, "square", 0.1); // quick rising blip
}

export function playGameOverSound(): void {
  playTone(523, 523, 0.12, "square", 0.08, 0);     // C5
  playTone(392, 392, 0.12, "square", 0.08, 0.13);  // G4, starts a moment later
  playTone(330, 330, 0.12, "square", 0.08, 0.26);  // E4
  playTone(262, 262, 0.35, "square", 0.08, 0.39);  // C4, the last one rings longer
}

// A run begins: four notes going up
export function playStartSound(): void {
  playTone(262, 262, 0.08, "square", 0.08, 0);     // C4
  playTone(330, 330, 0.08, "square", 0.08, 0.08);  // E4
  playTone(392, 392, 0.08, "square", 0.08, 0.16);  // G4
  playTone(523, 523, 0.2, "square", 0.08, 0.24);   // C5, rings longer
}

// A new personal best: a short fanfare, higher and happier than the start sound
export function playNewBestSound(): void {
  playTone(523, 523, 0.1, "square", 0.08, 0);      // C5
  playTone(659, 659, 0.1, "square", 0.08, 0.1);    // E5
  playTone(784, 784, 0.1, "square", 0.08, 0.2);    // G5
  playTone(1047, 1047, 0.4, "square", 0.08, 0.3);  // C6, the last one rings longer
}

// In the menus
export function playClickSound(): void {
  playTone(440, 440, 0.05, "square", 0.06); // a short tick
}

// "Press start" on the Insert coin screen: two notes like a coin in a machine
export function playCoinSound(): void {
  playTone(988, 988, 0.08, "square", 0.08, 0);     // B5
  playTone(1319, 1319, 0.3, "square", 0.08, 0.08); // E6, rings longer
}

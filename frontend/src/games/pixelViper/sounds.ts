// Retro sound effects, generated with the Web Audio API (no audio files).

// One shared sound system for the whole app, created the first time it is needed
let audioContext: AudioContext | null = null;

function getContext(): AudioContext {
  audioContext ??= new AudioContext();
  return audioContext;
}

// Call this when the player starts a game (after a click). Browsers only allow
// sound after the user has interacted with the page, until then the context is "suspended".
export function initAudio(): void {
  const context = getContext();
  if (context.state === "suspended") {
    void context.resume();
  }
}

// A tone has a pitch at the beginning and end, how long it lasts, if its "square", "sawtooth" type and what the volume is
function playTone(startHz: number, endHz: number, seconds: number, type: OscillatorType, volume: number, delay = 0): void {
  const context = getContext();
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

export function playEatSound(): void {
  playTone(300, 600, 0.1, "square", 0.1); // quick rising blip
}

export function playGameOverSound(): void {
  playTone(523, 523, 0.12, "square", 0.08, 0);     // C5
  playTone(392, 392, 0.12, "square", 0.08, 0.13);  // G4, starts a moment later
  playTone(330, 330, 0.12, "square", 0.08, 0.26);  // E4
  playTone(262, 262, 0.35, "square", 0.08, 0.39);  // C4, the last one rings longer
}
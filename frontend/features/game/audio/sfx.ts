import type { GameEvent, GameStore } from "../state/gameStore";

/**
 * Sound effects (M3.10), synthesized with WebAudio: no audio file to load,
 * a short "chiptune" voice per game event. Silent when the setting is off,
 * when the browser has no AudioContext (tests) or before the first key press
 * (browsers only allow sound after a user gesture).
 */
export type SoundName =
  "bell" | "coin" | "success" | "fanfare" | "error" | "blip" | "door" | "work" | "alert";

interface Note {
  /** Frequency in Hz. */
  f: number;
  /** Start (s) after the sound begins. */
  t: number;
  /** Length (s). */
  d: number;
  type?: OscillatorType;
  gain?: number;
}

export const SOUNDS: Record<SoundName, Note[]> = {
  bell: [
    { f: 1568, t: 0, d: 0.5, type: "triangle", gain: 0.25 },
    { f: 2093, t: 0, d: 0.35, type: "sine", gain: 0.12 },
  ],
  coin: [
    { f: 988, t: 0, d: 0.07, type: "square", gain: 0.08 },
    { f: 1319, t: 0.07, d: 0.16, type: "square", gain: 0.08 },
  ],
  success: [
    { f: 523, t: 0, d: 0.09, type: "triangle" },
    { f: 659, t: 0.09, d: 0.09, type: "triangle" },
    { f: 784, t: 0.18, d: 0.18, type: "triangle" },
  ],
  fanfare: [
    { f: 523, t: 0, d: 0.12, type: "square", gain: 0.07 },
    { f: 659, t: 0.12, d: 0.12, type: "square", gain: 0.07 },
    { f: 784, t: 0.24, d: 0.12, type: "square", gain: 0.07 },
    { f: 1047, t: 0.36, d: 0.4, type: "square", gain: 0.07 },
  ],
  error: [
    { f: 220, t: 0, d: 0.12, type: "sawtooth", gain: 0.06 },
    { f: 165, t: 0.12, d: 0.2, type: "sawtooth", gain: 0.06 },
  ],
  blip: [{ f: 660, t: 0, d: 0.05, type: "square", gain: 0.05 }],
  door: [
    { f: 330, t: 0, d: 0.1, type: "triangle", gain: 0.12 },
    { f: 247, t: 0.1, d: 0.16, type: "triangle", gain: 0.12 },
  ],
  work: [
    { f: 440, t: 0, d: 0.06, type: "triangle", gain: 0.1 },
    { f: 880, t: 0.06, d: 0.1, type: "triangle", gain: 0.1 },
  ],
  alert: [
    { f: 880, t: 0, d: 0.08, type: "square", gain: 0.05 },
    { f: 880, t: 0.14, d: 0.08, type: "square", gain: 0.05 },
  ],
};

/** Which sound a game event makes (null: none). */
export function soundFor(event: GameEvent): SoundName | null {
  switch (event.type) {
    case "mission-completed":
      return "fanfare";
    case "objective-completed":
    case "work-done":
      return "work";
    case "travel":
      return "door";
    case "interacted":
      return "blip";
    case "sim": {
      const e = event.event;
      switch (e.type) {
        case "bell":
          return "bell";
        case "checked-out":
        case "order-served":
          return "coin";
        case "checked-in":
        case "room-ready":
        case "request-done":
        case "escorted":
          return "success";
        case "built":
        case "objective-done":
        case "level-up":
          return "fanfare";
        case "inspection-failed":
        case "request-expired":
        case "bankrupt":
          return "error";
        case "request-new":
        case "order-ready":
        case "random-event":
          return "alert";
        default:
          return null;
      }
    }
    default:
      return null;
  }
}

/** Plays the game's sounds; returns the function that stops listening. */
export function attachSounds(store: GameStore): () => void {
  if (typeof window === "undefined") return () => {};
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return () => {};
  let ctx: AudioContext | null = null;
  let last = 0;

  const unlock = () => {
    if (!ctx) {
      try {
        ctx = new Ctor();
      } catch {
        return;
      }
    }
    if (ctx.state === "suspended") void ctx.resume();
  };
  window.addEventListener("keydown", unlock);
  window.addEventListener("pointerdown", unlock);

  const play = (name: SoundName) => {
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    // Avoid a cacophony when many events arrive in the same frame.
    if (now - last < 0.04) return;
    last = now;
    for (const note of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type ?? "square";
      osc.frequency.value = note.f;
      const peak = note.gain ?? 0.09;
      gain.gain.setValueAtTime(0, now + note.t);
      gain.gain.linearRampToValueAtTime(peak, now + note.t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.t + note.d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + note.t);
      osc.stop(now + note.t + note.d + 0.02);
    }
  };

  const off = store.on((event) => {
    if (!store.getState().settings.sound) return;
    const name = soundFor(event);
    if (name) play(name);
  });
  return () => {
    off();
    window.removeEventListener("keydown", unlock);
    window.removeEventListener("pointerdown", unlock);
    void ctx?.close();
  };
}

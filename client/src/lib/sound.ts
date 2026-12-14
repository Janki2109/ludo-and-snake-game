import { Howl } from "howler";

// Original synthesized WAV tones (see scripts/gen-sounds.mjs) — no external/
// copyrighted audio.
const SOUND_PATHS = {
  dice: "/sounds/dice.wav",
  move: "/sounds/move.wav",
  capture: "/sounds/capture.wav",
  join: "/sounds/join.wav",
  win: "/sounds/win.wav",
  slide: "/sounds/slide.wav",
  click: "/sounds/click.wav",
  hiss: "/sounds/hiss.wav",
  climb: "/sounds/climb.wav",
};

type SoundName = keyof typeof SOUND_PATHS;

const cache = new Map<SoundName, Howl>();
let muted = false;
let volume = 0.6;

function get(name: SoundName): Howl {
  let h = cache.get(name);
  if (!h) {
    h = new Howl({ src: [SOUND_PATHS[name]], volume, onloaderror: () => {} });
    cache.set(name, h);
  }
  return h;
}

export function playSound(name: SoundName) {
  if (muted) return;
  try {
    get(name).play();
  } catch {
    // Asset missing in dev — ignore silently rather than throwing.
  }
}

export function setMuted(value: boolean) {
  muted = value;
}

export function setVolume(value: number) {
  volume = value;
  cache.forEach((h) => h.volume(value));
}

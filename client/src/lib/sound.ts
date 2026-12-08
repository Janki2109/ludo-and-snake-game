import { Howl } from "howler";

// Placeholder royalty-free-style short tones encoded as data URIs are avoided here;
// real asset files should be dropped into /public/sounds and referenced by path.
const SOUND_PATHS = {
  dice: "/sounds/dice.mp3",
  move: "/sounds/move.mp3",
  capture: "/sounds/capture.mp3",
  join: "/sounds/join.mp3",
  win: "/sounds/win.mp3",
  slide: "/sounds/slide.mp3",
  click: "/sounds/click.mp3",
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

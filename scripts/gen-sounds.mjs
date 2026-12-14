// Generates small original synthesized WAV sound effects (sine/noise tones) for
// the game — no external/copyrighted audio, just simple PCM synthesis.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SAMPLE_RATE = 44100;
const outDir = join(process.cwd(), "client", "public", "sounds");
mkdirSync(outDir, { recursive: true });

function writeWav(name, samples) {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  writeFileSync(join(outDir, `${name}.wav`), buffer);
  console.log(`wrote ${name}.wav (${(samples.length / SAMPLE_RATE).toFixed(2)}s)`);
}

function envelope(n, total, attack = 0.02, release = 0.3) {
  const t = n / SAMPLE_RATE;
  const total_t = total / SAMPLE_RATE;
  if (t < attack) return t / attack;
  if (t > total_t - release) return Math.max(0, (total_t - t) / release);
  return 1;
}

function tone(freqFn, durationSec, { attack = 0.01, release = 0.1, gain = 0.5 } = {}) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const f = freqFn(t);
    out[i] = Math.sin(2 * Math.PI * f * t) * envelope(i, n, attack, release) * gain;
  }
  return out;
}

function noiseBurst(durationSec, { gain = 0.3 } = {}) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = (Math.random() * 2 - 1) * envelope(i, n, 0.005, durationSec * 0.8) * gain;
  }
  return out;
}

function concat(...arrs) {
  const total = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Float32Array(total);
  let off = 0;
  for (const a of arrs) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

// Dice: a few quick noise "clicks" (rattling) ending on a short higher tone (settle).
writeWav(
  "dice",
  concat(
    noiseBurst(0.06, { gain: 0.25 }),
    noiseBurst(0.05, { gain: 0.22 }),
    noiseBurst(0.05, { gain: 0.2 }),
    tone(() => 740, 0.08, { gain: 0.3 })
  )
);

// Move: short upward chirp.
writeWav("move", tone((t) => 300 + t * 500, 0.12, { gain: 0.35 }));

// Capture: descending "gotcha" tone.
writeWav("capture", tone((t) => 700 - t * 400, 0.25, { gain: 0.4 }));

// Join: friendly two-note chime.
writeWav(
  "join",
  concat(tone(() => 523.25, 0.12, { gain: 0.35 }), tone(() => 659.25, 0.16, { gain: 0.35 }))
);

// Win: ascending triumphant arpeggio.
writeWav(
  "win",
  concat(
    tone(() => 523.25, 0.14, { gain: 0.4 }),
    tone(() => 659.25, 0.14, { gain: 0.4 }),
    tone(() => 783.99, 0.14, { gain: 0.4 }),
    tone(() => 1046.5, 0.3, { gain: 0.45, release: 0.25 })
  )
);

// Slide (snake/ladder): smooth downward/upward sweep.
writeWav("slide", tone((t) => 500 - t * 250, 0.35, { gain: 0.3, release: 0.2 }));

// Click: tiny UI blip.
writeWav("click", tone(() => 880, 0.05, { attack: 0.002, release: 0.04, gain: 0.3 }));

// Hiss (snake strike): a sustained filtered-ish noise swell then a short sharp snap.
function hissNoise(durationSec, { gain = 0.3 } = {}) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const raw = Math.random() * 2 - 1;
    lp += (raw - lp) * 0.08; // crude low-pass for a softer "sss" texture
    out[i] = lp * envelope(i, n, 0.08, durationSec * 0.5) * gain;
  }
  return out;
}
writeWav(
  "hiss",
  concat(hissNoise(0.4, { gain: 0.35 }), noiseBurst(0.08, { gain: 0.5 }), tone(() => 180, 0.1, { gain: 0.3, release: 0.08 }))
);

// Climb (ladder): four quick ascending wooden-sounding plucks.
writeWav(
  "climb",
  concat(
    tone(() => 392, 0.09, { gain: 0.3, release: 0.05 }),
    tone(() => 440, 0.09, { gain: 0.3, release: 0.05 }),
    tone(() => 523.25, 0.09, { gain: 0.3, release: 0.05 }),
    tone(() => 587.33, 0.14, { gain: 0.35, release: 0.08 })
  )
);

console.log("Done. Files in", outDir);

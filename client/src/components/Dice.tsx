import { motion } from "framer-motion";

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
};

// Target cube rotation (deg) that brings each face to point at the viewer.
const FACE_ROTATION: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  3: [0, -90],
  4: [0, 90],
  2: [-90, 0],
  5: [90, 0],
};

const SIZE = 64; // px, half-size used for translateZ

function Face({ value, rotate }: { value: number; rotate: string }) {
  return (
    <div
      className="absolute inset-0 rounded-lg bg-white shadow-inner"
      style={{ transform: rotate, backfaceVisibility: "hidden" }}
    >
      {PIPS[value].map(([x, y], i) => (
        <span
          key={i}
          className="absolute w-2.5 h-2.5 rounded-full bg-black"
          style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)" }}
        />
      ))}
    </div>
  );
}

interface Props {
  value: number | null;
  rolling: boolean;
  disabled?: boolean;
  onRoll: () => void;
}

export default function Dice({ value, rolling, disabled, onRoll }: Props) {
  const shown = value ?? 1;
  const [rx, ry] = FACE_ROTATION[shown];
  // Add extra full spins while rolling so it visibly tumbles before settling
  // on the real server-provided face.
  const targetX = rolling ? rx + 360 * 2 : rx;
  const targetY = rolling ? ry + 360 * 3 : ry;

  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ perspective: 400 }}>
        <motion.button
          onClick={onRoll}
          disabled={disabled || rolling}
          animate={{ rotateX: targetX, rotateY: targetY }}
          transition={{ duration: rolling ? 0.9 : 0.4, ease: "easeOut" }}
          className="relative disabled:opacity-40"
          style={{
            width: SIZE,
            height: SIZE,
            transformStyle: "preserve-3d",
          }}
        >
          <Face value={1} rotate={`translateZ(${SIZE / 2}px)`} />
          <Face value={6} rotate={`rotateY(180deg) translateZ(${SIZE / 2}px)`} />
          <Face value={3} rotate={`rotateY(90deg) translateZ(${SIZE / 2}px)`} />
          <Face value={4} rotate={`rotateY(-90deg) translateZ(${SIZE / 2}px)`} />
          <Face value={2} rotate={`rotateX(90deg) translateZ(${SIZE / 2}px)`} />
          <Face value={5} rotate={`rotateX(-90deg) translateZ(${SIZE / 2}px)`} />
        </motion.button>
      </div>
      <span className="text-xs text-white/50">{disabled ? "Waiting..." : "Tap to roll"}</span>
    </div>
  );
}

import { motion } from "framer-motion";
import { useState } from "react";

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
};

interface Props {
  value: number | null;
  rolling: boolean;
  disabled?: boolean;
  onRoll: () => void;
}

export default function Dice({ value, rolling, disabled, onRoll }: Props) {
  const [displayValue, setDisplayValue] = useState(value ?? 1);

  if (rolling) {
    const id = setInterval(() => setDisplayValue(1 + Math.floor(Math.random() * 6)), 80);
    setTimeout(() => clearInterval(id), 600);
  }

  const shown = rolling ? displayValue : value ?? 1;

  return (
    <div className="flex flex-col items-center gap-3">
      <motion.button
        onClick={onRoll}
        disabled={disabled || rolling}
        animate={rolling ? { rotate: [0, 90, 180, 270, 360] } : {}}
        transition={{ duration: 0.6 }}
        className="w-16 h-16 rounded-lg bg-white relative shadow-lg disabled:opacity-40"
      >
        {PIPS[shown].map(([x, y], i) => (
          <span
            key={i}
            className="absolute w-2.5 h-2.5 rounded-full bg-black"
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)" }}
          />
        ))}
      </motion.button>
      <span className="text-xs text-white/50">{disabled ? "Waiting..." : "Tap to roll"}</span>
    </div>
  );
}

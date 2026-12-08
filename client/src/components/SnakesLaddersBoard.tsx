import { motion } from "framer-motion";
import { SNAKES, LADDERS } from "../game/snakesLaddersBoard";

export interface SLTokenView {
  id: string;
  color: string;
  position: number; // 0 = base, 1-100
}

interface Props {
  tokens: SLTokenView[];
}

const CELL = 42;
const SIZE = CELL * 10;

function cellToCoords(cell: number): [number, number] {
  // Boustrophedon numbering: row 0 at bottom, snakes left-right/right-left alternating.
  const row = Math.floor((cell - 1) / 10);
  let col = (cell - 1) % 10;
  if (row % 2 === 1) col = 9 - col;
  const y = SIZE - (row + 1) * CELL;
  const x = col * CELL;
  return [x, y];
}

export default function SnakesLaddersBoard({ tokens }: Props) {
  const grouped = new Map<number, SLTokenView[]>();
  for (const t of tokens) {
    const pos = Math.max(t.position, 1);
    grouped.set(pos, [...(grouped.get(pos) ?? []), t]);
  }

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[520px] mx-auto rounded-xl bg-[#111827] select-none">
      {Array.from({ length: 100 }).map((_, i) => {
        const cell = i + 1;
        const [x, y] = cellToCoords(cell);
        const isSnakeHead = !!SNAKES[cell];
        const isLadderBase = !!LADDERS[cell];
        return (
          <g key={cell}>
            <rect
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              fill={isSnakeHead ? "#3a1f1f" : isLadderBase ? "#1f3a24" : (Math.floor((cell - 1) / 10) + cell) % 2 === 0 ? "#1b2233" : "#202840"}
              stroke="#0b0f1a"
            />
            <text x={x + 4} y={y + 14} fontSize={10} fill="#ffffff55">
              {cell}
            </text>
          </g>
        );
      })}

      {Object.entries(SNAKES).map(([from, to]) => {
        const [x1, y1] = cellToCoords(Number(from));
        const [x2, y2] = cellToCoords(to);
        return (
          <line key={`s-${from}`} x1={x1 + CELL / 2} y1={y1 + CELL / 2} x2={x2 + CELL / 2} y2={y2 + CELL / 2} stroke="#e23b3b" strokeWidth={3} strokeDasharray="4 3" opacity={0.7} />
        );
      })}
      {Object.entries(LADDERS).map(([from, to]) => {
        const [x1, y1] = cellToCoords(Number(from));
        const [x2, y2] = cellToCoords(to);
        return (
          <line key={`l-${from}`} x1={x1 + CELL / 2} y1={y1 + CELL / 2} x2={x2 + CELL / 2} y2={y2 + CELL / 2} stroke="#2fa84f" strokeWidth={3} opacity={0.7} />
        );
      })}

      {Array.from(grouped.entries()).map(([cell, group]) => {
        const [x, y] = cellToCoords(cell);
        return group.map((t, i) => {
          const angle = (i / group.length) * Math.PI * 2;
          const spread = group.length > 1 ? 8 : 0;
          const cx = x + CELL / 2 + Math.cos(angle) * spread;
          const cy = y + CELL / 2 + Math.sin(angle) * spread;
          return (
            <motion.circle
              key={t.id}
              animate={{ cx, cy }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              r={CELL * 0.22}
              fill={t.color}
              stroke="#00000055"
              strokeWidth={1.5}
            />
          );
        });
      })}
    </svg>
  );
}

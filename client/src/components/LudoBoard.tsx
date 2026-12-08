import { motion } from "framer-motion";
import { PATH, SAFE_CELLS, tokenCoords, COLOR_HEX, type LudoColor } from "../game/ludoBoard";

export interface LudoTokenView {
  id: string;
  color: LudoColor;
  progress: number;
}

interface Props {
  tokens: LudoTokenView[];
  onTokenClick?: (tokenId: string) => void;
  movableTokenIds?: Set<string>;
}

const CELL = 32;
const SIZE = CELL * 15;

const YARD_RECTS: { color: LudoColor; x: number; y: number }[] = [
  { color: "red", x: 0, y: 0 },
  { color: "green", x: 9, y: 0 },
  { color: "yellow", x: 9, y: 9 },
  { color: "blue", x: 0, y: 9 },
];

export default function LudoBoard({ tokens, onTokenClick, movableTokenIds }: Props) {
  const pathSet = new Set(PATH.map(([r, c]) => `${r},${c}`));

  const grouped = new Map<string, LudoTokenView[]>();
  for (const t of tokens) {
    const [r, c] = tokenCoords(t.color, t.progress, 0);
    const key = `${r},${c}`;
    grouped.set(key, [...(grouped.get(key) ?? []), t]);
  }

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[520px] mx-auto rounded-xl bg-[#111827] select-none">
      {YARD_RECTS.map(({ color, x, y }) => (
        <rect key={color} x={x * CELL} y={y * CELL} width={6 * CELL} height={6 * CELL} fill={COLOR_HEX[color]} opacity={0.18} rx={12} />
      ))}

      {Array.from({ length: 15 }).map((_, r) =>
        Array.from({ length: 15 }).map((_, c) => {
          const isPath = pathSet.has(`${r},${c}`);
          const isCenter = r === 7 && c === 7;
          const isHomeCol = !isPath && !isCenter && ((r === 7 && c >= 1 && c <= 13) || (c === 7 && r >= 1 && r <= 13));
          if (!isPath && !isHomeCol && !isCenter) return null;
          const idx = PATH.findIndex(([pr, pc]) => pr === r && pc === c);
          const safe = idx >= 0 && SAFE_CELLS.has(idx);
          return (
            <rect
              key={`${r}-${c}`}
              x={c * CELL}
              y={r * CELL}
              width={CELL}
              height={CELL}
              fill={isCenter ? "#f5c542" : safe ? "#2a2f3d" : "#1b2233"}
              stroke="#0b0f1a"
              strokeWidth={1}
            />
          );
        })
      )}

      {Array.from(grouped.entries()).map(([key, group]) => {
        const [r, c] = key.split(",").map(Number);
        return group.map((t, i) => {
          const angle = (i / group.length) * Math.PI * 2;
          const spread = group.length > 1 ? 7 : 0;
          const cx = c * CELL + CELL / 2 + Math.cos(angle) * spread;
          const cy = r * CELL + CELL / 2 + Math.sin(angle) * spread;
          const movable = movableTokenIds?.has(t.id);
          return (
            <motion.circle
              key={t.id}
              animate={{ cx, cy }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              r={CELL * 0.3}
              fill={COLOR_HEX[t.color]}
              stroke={movable ? "#fff" : "#00000055"}
              strokeWidth={movable ? 3 : 1.5}
              onClick={() => movable && onTokenClick?.(t.id)}
              style={{ cursor: movable ? "pointer" : "default" }}
            />
          );
        });
      })}
    </svg>
  );
}

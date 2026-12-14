import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SNAKES, LADDERS } from "../game/snakesLaddersBoard";
import { IMAGES } from "../assets/gameImages";

export interface SLTokenView {
  id: string;
  color: string;
  position: number; // 0 = base, 1-100
}

export interface SlideEvent {
  tokenId: string;
  from: number;
  to: number;
  kind: "snake" | "ladder";
  seq: number;
}

interface Props {
  tokens: SLTokenView[];
  event?: SlideEvent | null;
}

const CELL = 42;
const SIZE = CELL * 10;

const prefersReducedMotion =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// The three largest drops get a real snake-head photo; the rest are vector-only.
const SNAKE_PHOTO: Record<number, string> = {
  87: IMAGES.snake2, // cobra, mouth open — the biggest drop
  99: IMAGES.mainSnake,
  62: IMAGES.snake1,
};

function cellToCoords(cell: number): [number, number] {
  // Boustrophedon numbering: row 0 at bottom, snakes left-right/right-left alternating.
  const row = Math.floor((cell - 1) / 10);
  let col = (cell - 1) % 10;
  if (row % 2 === 1) col = 9 - col;
  const y = SIZE - (row + 1) * CELL;
  const x = col * CELL;
  return [x, y];
}

function cellCenter(cell: number): [number, number] {
  const [x, y] = cellToCoords(cell);
  return [x + CELL / 2, y + CELL / 2];
}

/** A natural-looking curved path between two cells, with a couple of lateral wiggles. */
function curvedPath(fromCell: number, toCell: number): string {
  const [x1, y1] = cellCenter(fromCell);
  const [x2, y2] = cellCenter(toCell);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const wiggle = Math.min(len * 0.18, 30);
  const p1x = x1 + dx * 0.33 + nx * wiggle;
  const p1y = y1 + dy * 0.33 + ny * wiggle;
  const p2x = x1 + dx * 0.66 - nx * wiggle;
  const p2y = y1 + dy * 0.66 - ny * wiggle;
  return `M ${x1} ${y1} C ${p1x} ${p1y}, ${p2x} ${p2y}, ${x2} ${y2}`;
}

type Phase = "idle" | "pause" | "strike" | "travel" | "done";

export default function SnakesLaddersBoard({ tokens, event }: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [active, setActive] = useState<SlideEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const lastSeqRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!event || event.seq === lastSeqRef.current) return;
    lastSeqRef.current = event.seq;
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setActive(event);
    const schedule = (ms: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, prefersReducedMotion ? 0 : ms));
    };

    if (event.kind === "snake") {
      setPhase("pause");
      schedule(280, () => {
        setPhase("strike");
        setToast("OH NO! THE SNAKE BIT YOU!");
      });
      schedule(280 + 420, () => setPhase("travel"));
      schedule(280 + 420 + 650, () => {
        setPhase("done");
        setToast(null);
        setActive(null);
      });
    } else {
      setPhase("pause");
      schedule(150, () => {
        setPhase("travel");
        setToast("AMAZING! YOU CLIMBED A LADDER!");
      });
      schedule(150 + 600, () => {
        setPhase("done");
        setToast(null);
        setActive(null);
      });
    }

    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, [event]);

  const grouped = new Map<number, SLTokenView[]>();
  for (const t of tokens) {
    let pos = Math.max(t.position, 1);
    // While an event animates this token, override its rendered position:
    // stays at `from` during pause/strike, moves to `to` during travel/done.
    if (active && t.id === active.tokenId) {
      pos = phase === "travel" || phase === "done" ? active.to : active.from;
    }
    grouped.set(pos, [...(grouped.get(pos) ?? []), t]);
  }

  const biteSnakeCell = active?.kind === "snake" ? active.from : null;
  const climbLadderCell = active?.kind === "ladder" ? active.from : null;

  return (
    <div className="relative w-full max-w-[520px] mx-auto">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="w-full rounded-xl select-none shadow-2xl"
        style={{ background: "linear-gradient(160deg, #e9dcb8 0%, #d8c795 60%, #c9b878 100%)" }}
      >
        {Array.from({ length: 100 }).map((_, i) => {
          const cell = i + 1;
          const [x, y] = cellToCoords(cell);
          const isSnakeHead = !!SNAKES[cell];
          const isLadderBase = !!LADDERS[cell];
          const checker = (Math.floor((cell - 1) / 10) + cell) % 2 === 0;
          return (
            <g key={cell}>
              <rect
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                fill={isSnakeHead ? "#5c2a1f33" : isLadderBase ? "#2f6b3833" : checker ? "#f3ead0" : "#e8dcb4"}
                stroke="#5c4a2a55"
              />
              <text x={x + 4} y={y + 13} fontSize={9.5} fill="#5c4a2a99" fontWeight={600}>
                {cell}
              </text>
            </g>
          );
        })}

        {/* Wooden ladders */}
        {Object.entries(LADDERS).map(([from, to]) => {
          const [x1, y1] = cellCenter(Number(from));
          const [x2, y2] = cellCenter(to);
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 5;
          const ny = (dx / len) * 5;
          const rungCount = Math.max(3, Math.round(len / 14));
          const lit = climbLadderCell === Number(from) && (phase === "travel" || phase === "strike");
          return (
            <g key={`l-${from}`} opacity={0.95}>
              <line x1={x1 + nx} y1={y1 + ny} x2={x2 + nx} y2={y2 + ny} stroke="#8a5a2b" strokeWidth={3.5} strokeLinecap="round" />
              <line x1={x1 - nx} y1={y1 - ny} x2={x2 - nx} y2={y2 - ny} stroke="#8a5a2b" strokeWidth={3.5} strokeLinecap="round" />
              {Array.from({ length: rungCount }).map((_, i) => {
                const t = (i + 0.5) / rungCount;
                const rx1 = x1 + dx * t + nx;
                const ry1 = y1 + dy * t + ny;
                const rx2 = x1 + dx * t - nx;
                const ry2 = y1 + dy * t - ny;
                return (
                  <line
                    key={i}
                    x1={rx1}
                    y1={ry1}
                    x2={rx2}
                    y2={ry2}
                    stroke={lit ? "#ffd86b" : "#a6723a"}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          );
        })}

        {/* Snakes: tapered curved bodies with scale texture */}
        {Object.entries(SNAKES).map(([from, to]) => {
          const fromCell = Number(from);
          const path = curvedPath(fromCell, to);
          const striking = biteSnakeCell === fromCell && phase === "strike";
          const bodyColor = fromCell % 2 === 0 ? "#2f7d4a" : "#5a8a2f";
          return (
            <g key={`s-${from}`}>
              <path d={path} fill="none" stroke="#00000030" strokeWidth={10} strokeLinecap="round" />
              <path d={path} fill="none" stroke={bodyColor} strokeWidth={8} strokeLinecap="round" />
              <path
                d={path}
                fill="none"
                stroke="#ffffff30"
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray="2 7"
              />
              <motion.circle
                cx={cellCenter(fromCell)[0]}
                cy={cellCenter(fromCell)[1]}
                r={striking ? 11 : 8}
                fill={bodyColor}
                stroke="#00000055"
                strokeWidth={1.5}
                animate={striking ? { scale: [1, 1.35, 1.1], rotate: [0, -8, 8, 0] } : { scale: 1, rotate: 0 }}
                transition={{ duration: 0.4 }}
                style={{ transformOrigin: "center" }}
              />
            </g>
          );
        })}
      </svg>

      {/* Real snake-head photos for the three biggest drops, positioned over their head cell */}
      {Object.keys(SNAKES).map((from) => {
        const fromCell = Number(from);
        const photo = SNAKE_PHOTO[fromCell];
        if (!photo) return null;
        const [x, y] = cellToCoords(fromCell);
        const pctX = (x / SIZE) * 100;
        const pctY = (y / SIZE) * 100;
        const striking = biteSnakeCell === fromCell && phase === "strike";
        return (
          <motion.img
            key={fromCell}
            src={photo}
            alt=""
            aria-hidden
            loading="lazy"
            className="absolute rounded-full object-cover shadow-lg ring-2 ring-black/30 pointer-events-none"
            style={{
              left: `${pctX}%`,
              top: `${pctY}%`,
              width: `${(CELL / SIZE) * 100 * 1.6}%`,
              height: `${(CELL / SIZE) * 100 * 1.6}%`,
              transform: "translate(-15%, -15%)",
            }}
            animate={striking ? { scale: [1, 1.3, 1.1] } : { scale: 1 }}
            transition={{ duration: 0.4 }}
          />
        );
      })}

      {/* Tokens */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 w-full h-full pointer-events-none">
        {Array.from(grouped.entries()).map(([cell, group]) => {
          const [x, y] = cellToCoords(cell);
          return group.map((t, i) => {
            const angle = (i / group.length) * Math.PI * 2;
            const spread = group.length > 1 ? 8 : 0;
            const cx = x + CELL / 2 + Math.cos(angle) * spread;
            const cy = y + CELL / 2 + Math.sin(angle) * spread;
            const isAnimating = active?.tokenId === t.id;
            return (
              <motion.circle
                key={t.id}
                animate={{ cx, cy, scale: isAnimating && phase === "travel" ? [1, 1.15, 1] : 1 }}
                transition={
                  isAnimating && phase === "travel"
                    ? { duration: prefersReducedMotion ? 0 : 0.6, ease: "easeInOut" }
                    : { type: "spring", stiffness: 220, damping: 20 }
                }
                r={CELL * 0.22}
                fill={t.color}
                stroke="#00000055"
                strokeWidth={1.5}
                style={{ transformOrigin: "center" }}
              />
            );
          });
        })}
      </svg>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.9 }}
            className={`absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full font-bold text-sm shadow-xl ${
              active?.kind === "snake" ? "bg-ludored text-white" : "bg-ludogreen text-white"
            }`}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

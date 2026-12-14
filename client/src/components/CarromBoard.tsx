import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface CarromPieceView {
  id: string;
  kind: "striker" | "white" | "black" | "queen";
  x: number;
  y: number;
  pocketed: boolean;
}

export interface TrajectoryFrameView {
  id: string;
  x: number;
  y: number;
  pocketed: boolean;
}

interface Props {
  pieces: CarromPieceView[];
  myBaselineY: number; // 940 or 60 depending on seat
  myColor: "white" | "black";
  canPlay: boolean;
  trajectory?: TrajectoryFrameView[][] | null;
  onShoot: (startFraction: number, angle: number, power: number) => void;
}

const BOARD_SIZE = 1000;
const BASELINE_X_MIN = 200;
const BASELINE_X_MAX = 800;

const PIECE_COLOR: Record<CarromPieceView["kind"], string> = {
  striker: "#f5e6c8",
  white: "#f8f8f2",
  black: "#1a1a1a",
  queen: "#c62368",
};

export default function CarromBoard({ pieces, myBaselineY, myColor, canPlay, trajectory, onShoot }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragNow, setDragNow] = useState<{ x: number; y: number } | null>(null);
  const [animFrames, setAnimFrames] = useState<TrajectoryFrameView[][] | null>(trajectory ?? null);
  const [animIndex, setAnimIndex] = useState(0);

  if (trajectory && trajectory !== animFrames) {
    setAnimFrames(trajectory);
    setAnimIndex(0);
  }

  const toLocal = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * BOARD_SIZE;
    const y = ((clientY - rect.top) / rect.height) * BOARD_SIZE;
    return { x, y };
  };

  const startDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canPlay) return;
    const p = toLocal(e.clientX, e.clientY);
    const clampedX = Math.min(BASELINE_X_MAX, Math.max(BASELINE_X_MIN, p.x));
    setDragStart({ x: clampedX, y: myBaselineY });
    setDragNow({ x: clampedX, y: myBaselineY });
  };

  const moveDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStart) return;
    setDragNow(toLocal(e.clientX, e.clientY));
  };

  const endDrag = () => {
    if (!dragStart || !dragNow) {
      setDragStart(null);
      setDragNow(null);
      return;
    }
    const dx = dragStart.x - dragNow.x;
    const dy = dragStart.y - dragNow.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const angle = Math.atan2(dy, dx);
      const power = Math.min(1, dist / 220);
      const startFraction = (dragStart.x - BASELINE_X_MIN) / (BASELINE_X_MAX - BASELINE_X_MIN);
      onShoot(startFraction, angle, power);
    }
    setDragStart(null);
    setDragNow(null);
  };

  const displayPieces = animFrames && animIndex < animFrames.length
    ? animFrames[animIndex]
    : pieces.map((p) => ({ id: p.id, x: p.x, y: p.y, pocketed: p.pocketed }));

  if (animFrames && animIndex < animFrames.length - 1) {
    setTimeout(() => setAnimIndex((i) => Math.min(i + 1, animFrames.length - 1)), 30);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        className="w-full max-w-[480px] aspect-square rounded-lg touch-none select-none"
        style={{ background: "#d8b589", cursor: canPlay ? "crosshair" : "default" }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <rect x={10} y={10} width={BOARD_SIZE - 20} height={BOARD_SIZE - 20} fill="none" stroke="#5a3b22" strokeWidth={14} />
        {[[0, 0], [BOARD_SIZE, 0], [0, BOARD_SIZE], [BOARD_SIZE, BOARD_SIZE]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={34} fill="#111" />
        ))}
        <line
          x1={BASELINE_X_MIN}
          y1={myBaselineY}
          x2={BASELINE_X_MAX}
          y2={myBaselineY}
          stroke={myColor === "white" ? "#f8f8f2" : "#1a1a1a"}
          strokeWidth={4}
          strokeDasharray="6 6"
          opacity={0.6}
        />
        <AnimatePresence>
          {displayPieces
            .filter((p) => !p.pocketed)
            .map((p) => {
              const kind = pieces.find((pp) => pp.id === p.id)?.kind ?? "white";
              return (
                <motion.circle
                  key={p.id}
                  cx={p.x}
                  cy={p.y}
                  r={kind === "striker" ? 18 : 14}
                  fill={PIECE_COLOR[kind]}
                  stroke="#000"
                  strokeOpacity={0.3}
                  strokeWidth={1.5}
                />
              );
            })}
        </AnimatePresence>
        {dragStart && dragNow && (
          <line
            x1={dragStart.x}
            y1={dragStart.y}
            x2={2 * dragStart.x - dragNow.x}
            y2={2 * dragStart.y - dragNow.y}
            stroke="#e63946"
            strokeWidth={4}
            opacity={0.7}
          />
        )}
      </svg>
      <p className="text-xs text-white/60">
        {canPlay ? "Drag from your baseline to aim, release to shoot." : "Waiting for opponent's shot..."}
      </p>
    </div>
  );
}

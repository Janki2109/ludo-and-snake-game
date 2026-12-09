import { motion } from "framer-motion";
import { PATH, SAFE_CELLS, tokenCoords, COLOR_HEX, type LudoColor } from "../game/ludoBoard";
import { IMAGES } from "../assets/gameImages";

export interface LudoTokenView {
  id: string;
  color: LudoColor;
  progress: number;
}

interface Props {
  tokens: LudoTokenView[];
  onTokenClick?: (tokenId: string) => void;
  movableTokenIds?: Set<string>;
  activeColor?: LudoColor | null;
}

const GRID = 15;
const CELL_PCT = 100 / GRID;

const pathSet = new Set(PATH.map(([r, c]) => `${r},${c}`));
const pathIndexOf = (r: number, c: number) => PATH.findIndex(([pr, pc]) => pr === r && pc === c);

// Which arm (color) a home-column cell belongs to, for tinting.
const HOME_COL_COLOR: Record<string, LudoColor> = {};
for (let i = 1; i <= 6; i++) {
  HOME_COL_COLOR[`7,${i}`] = "red";
  HOME_COL_COLOR[`${i},7`] = "green";
  HOME_COL_COLOR[`7,${14 - i}`] = "yellow";
  HOME_COL_COLOR[`${14 - i},7`] = "blue";
}

const YARD_QUADRANT: Record<LudoColor, { r0: number; c0: number }> = {
  red: { r0: 0, c0: 0 },
  green: { r0: 0, c0: 9 },
  yellow: { r0: 9, c0: 9 },
  blue: { r0: 9, c0: 0 },
};

const YARD_SLOT_OFFSETS: [number, number][] = [
  [1.5, 1.5],
  [1.5, 3.5],
  [3.5, 1.5],
  [3.5, 3.5],
];

// The pawns photo (client/public/images/ludo pawns.webp) shows four pawns
// side by side, left to right: red, blue, yellow, green — this maps each
// game color to its horizontal quarter-slice index for the CSS crop below.
const PAWN_SLICE_INDEX: Record<LudoColor, number> = { red: 0, blue: 1, yellow: 2, green: 3 };

function PawnToken({
  color,
  movable,
  onClick,
  stacked,
}: {
  color: LudoColor;
  movable: boolean;
  onClick?: () => void;
  stacked: boolean;
}) {
  const sliceX = (PAWN_SLICE_INDEX[color] / 3) * 100;
  return (
    <div
      onClick={onClick}
      className="relative"
      style={{
        width: stacked ? "72%" : "88%",
        height: stacked ? "72%" : "88%",
        cursor: movable ? "pointer" : onClick ? "default" : "default",
      }}
    >
      {movable && (
        <motion.div
          className="absolute inset-[-15%] rounded-full"
          style={{ background: `radial-gradient(circle, ${COLOR_HEX[color]}aa 0%, transparent 70%)` }}
          animate={{ opacity: [0.4, 0.9, 0.4], scale: [0.9, 1.1, 0.9] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div
        className="absolute inset-0 rounded-full overflow-hidden"
        style={{
          backgroundImage: `url(${IMAGES.ludoPawns})`,
          backgroundSize: "400% 150%",
          backgroundPosition: `${sliceX}% 22%`,
          boxShadow: movable
            ? `0 2px 6px rgba(0,0,0,0.55), 0 0 0 2px #fff, 0 0 10px 2px ${COLOR_HEX[color]}`
            : "0 2px 5px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.3)",
        }}
      />
    </div>
  );
}

export default function LudoBoard({ tokens, onTokenClick, movableTokenIds, activeColor }: Props) {
  const grouped = new Map<string, LudoTokenView[]>();
  for (const t of tokens) {
    const [r, c] = tokenCoords(t.color, t.progress, 0);
    const key = `${r},${c}`;
    grouped.set(key, [...(grouped.get(key) ?? []), t]);
  }

  // Yard (progress === -1) tokens get their own fixed slot per color so four
  // waiting pawns of the same color don't all stack on one point.
  const yardGroups: Record<LudoColor, LudoTokenView[]> = { red: [], green: [], yellow: [], blue: [] };
  for (const t of tokens) {
    if (t.progress === -1) yardGroups[t.color].push(t);
  }

  const cells: { r: number; c: number }[] = [];
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      // The 3x3 block at the center (rows/cols 6-8) is rendered as one
      // combined triangular "finish" piece below, not as individual cells.
      if (r >= 6 && r <= 8 && c >= 6 && c <= 8) continue;
      const isPath = pathSet.has(`${r},${c}`);
      const isHomeCol = !!HOME_COL_COLOR[`${r},${c}`];
      const inYard =
        (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c > 8) || (r > 8 && c < 6);
      if (!isPath && !isHomeCol && !inYard) continue;
      cells.push({ r, c });
    }
  }

  return (
    <div
      className="relative w-full max-w-[560px] mx-auto aspect-square rounded-[22px] p-2"
      style={{
        background: "linear-gradient(145deg, #2a1f14, #1a130c)",
        boxShadow:
          "0 20px 45px -10px rgba(0,0,0,0.6), 0 2px 0 rgba(255,255,255,0.06) inset, 0 -6px 18px rgba(0,0,0,0.5) inset",
      }}
    >
      <div
        className="relative w-full h-full rounded-2xl overflow-hidden select-none"
        style={{ background: "#ffffff", boxShadow: "0 4px 14px rgba(0,0,0,0.2) inset" }}
      >
        {/* Four home-base quadrants */}
        {(["red", "green", "yellow", "blue"] as LudoColor[]).map((color) => {
          const { r0, c0 } = YARD_QUADRANT[color];
          return (
            <div
              key={color}
              className="absolute rounded-2xl"
              style={{
                left: `${c0 * CELL_PCT}%`,
                top: `${r0 * CELL_PCT}%`,
                width: `${6 * CELL_PCT}%`,
                height: `${6 * CELL_PCT}%`,
                background: `linear-gradient(155deg, ${COLOR_HEX[color]}, ${COLOR_HEX[color]}cc 60%, ${COLOR_HEX[color]}99)`,
                boxShadow: "0 3px 10px rgba(0,0,0,0.35) inset, 0 1px 0 rgba(255,255,255,0.4) inset",
              }}
            >
              <div
                className="absolute rounded-xl bg-white/90"
                style={{ left: "16%", top: "16%", width: "68%", height: "68%", boxShadow: "0 2px 6px rgba(0,0,0,0.25) inset" }}
              >
                {YARD_SLOT_OFFSETS.map(([dy, dx], i) => (
                  <div
                    key={i}
                    className="absolute rounded-full border-2"
                    style={{
                      left: `${(dx / 6) * 100}%`,
                      top: `${(dy / 6) * 100}%`,
                      width: "34%",
                      height: "34%",
                      transform: "translate(-50%, -50%)",
                      borderColor: `${COLOR_HEX[color]}55`,
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {/* Track + home-column + yard-corner cells */}
        {cells.map(({ r, c }) => {
          const key = `${r},${c}`;
          const isPath = pathSet.has(key);
          const homeColColor = HOME_COL_COLOR[key];
          const idx = isPath ? pathIndexOf(r, c) : -1;
          const safe = idx >= 0 && SAFE_CELLS.has(idx);
          const startCellColor = ([
            ["red", 6, 1],
            ["green", 1, 8],
            ["yellow", 8, 13],
            ["blue", 13, 6],
          ] as [LudoColor, number, number][]).find(([, sr, sc]) => sr === r && sc === c)?.[0];

          return (
            <div
              key={key}
              className="absolute flex items-center justify-center"
              style={{
                left: `${c * CELL_PCT}%`,
                top: `${r * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
                background: homeColColor
                  ? `${COLOR_HEX[homeColColor]}99`
                  : startCellColor
                    ? COLOR_HEX[startCellColor]
                    : "#ffffff",
                borderRight: "1px solid #c7cdd6",
                borderBottom: "1px solid #c7cdd6",
              }}
            >
              {safe && (
                <span
                  className="leading-none"
                  style={{ fontSize: "min(2.8vw, 16px)", color: startCellColor || homeColColor ? "#ffffff" : "#d4af37" }}
                >
                  ★
                </span>
              )}
            </div>
          );
        })}

        {/* Center finish: four triangles meeting at the middle, spanning the
            3x3 block the per-cell loop above skips. */}
        <div
          className="absolute flex items-center justify-center"
          style={{ left: `${6 * CELL_PCT}%`, top: `${6 * CELL_PCT}%`, width: `${3 * CELL_PCT}%`, height: `${3 * CELL_PCT}%` }}
        >
          <div className="relative w-full h-full" style={{ boxShadow: "0 0 0 2px #00000022" }}>
            <div className="absolute inset-0" style={{ background: COLOR_HEX.green, clipPath: "polygon(0 0, 100% 0, 50% 50%)" }} />
            <div className="absolute inset-0" style={{ background: COLOR_HEX.yellow, clipPath: "polygon(100% 0, 100% 100%, 50% 50%)" }} />
            <div className="absolute inset-0" style={{ background: COLOR_HEX.blue, clipPath: "polygon(100% 100%, 0 100%, 50% 50%)" }} />
            <div className="absolute inset-0" style={{ background: COLOR_HEX.red, clipPath: "polygon(0 100%, 0 0, 50% 50%)" }} />
          </div>
        </div>

        {/* Idle (yard) pawns */}
        {(["red", "green", "yellow", "blue"] as LudoColor[]).map((color) =>
          yardGroups[color].map((t, i) => {
            const { r0, c0 } = YARD_QUADRANT[color];
            const [dy, dx] = YARD_SLOT_OFFSETS[i];
            const movable = movableTokenIds?.has(t.id);
            return (
              <div
                key={t.id}
                className="absolute flex items-center justify-center"
                style={{
                  left: `${(c0 + dx - 1) * CELL_PCT}%`,
                  top: `${(r0 + dy - 1) * CELL_PCT}%`,
                  width: `${CELL_PCT * 2}%`,
                  height: `${CELL_PCT * 2}%`,
                }}
              >
                <PawnToken color={color} movable={!!movable} stacked={false} onClick={() => movable && onTokenClick?.(t.id)} />
              </div>
            );
          })
        )}

        {/* Pawns on the track / home columns / center */}
        {Array.from(grouped.entries()).map(([key, group]) => {
          if (group[0].progress === -1) return null;
          const [r, c] = key.split(",").map(Number);
          return group.map((t, i) => {
            const movable = movableTokenIds?.has(t.id);
            const n = group.length;
            const dx = n > 1 ? ((i % 2) - 0.5) * 0.9 : 0;
            const dy = n > 1 ? (Math.floor(i / 2) - (n > 2 ? 0.5 : 0)) * 0.9 : 0;
            return (
              <motion.div
                key={t.id}
                className="absolute flex items-center justify-center z-10"
                animate={{
                  left: `${(c + dx) * CELL_PCT}%`,
                  top: `${(r + dy) * CELL_PCT}%`,
                }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                style={{ width: `${CELL_PCT}%`, height: `${CELL_PCT}%` }}
              >
                <PawnToken color={t.color} movable={!!movable} stacked={n > 1} onClick={() => movable && onTokenClick?.(t.id)} />
              </motion.div>
            );
          });
        })}
      </div>
      {activeColor && (
        <div
          className="pointer-events-none absolute inset-2 rounded-2xl"
          style={{ boxShadow: `0 0 0 3px ${COLOR_HEX[activeColor]}aa, 0 0 24px 4px ${COLOR_HEX[activeColor]}55` }}
        />
      )}
    </div>
  );
}

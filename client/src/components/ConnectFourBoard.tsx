import { motion } from "framer-motion";

export type Disc = "R" | "Y";

interface Props {
  board: (Disc | null)[][]; // board[col][row], row 0 = bottom
  onColumnClick?: (column: number) => void;
  canPlay: boolean;
}

const COLS = 7;
const ROWS = 6;
const DISC_COLOR: Record<Disc, string> = {
  R: "#ef4444",
  Y: "#facc15",
};

export default function ConnectFourBoard({ board, onColumnClick, canPlay }: Props) {
  const columnFull = (c: number) => board[c]?.every((cell) => cell !== null) ?? true;

  return (
    <div className="w-full max-w-[560px] mx-auto">
      <div className="grid grid-cols-7 gap-1 md:gap-2 rounded-2xl bg-blue-700 p-2 md:p-3 shadow-xl">
        {Array.from({ length: COLS }).map((_, c) => {
          const clickable = canPlay && !columnFull(c);
          return (
            <button
              key={c}
              onClick={() => clickable && onColumnClick?.(c)}
              disabled={!clickable}
              className={`flex flex-col-reverse gap-1 md:gap-2 rounded-lg ${
                clickable ? "cursor-pointer hover:bg-blue-600/60" : "cursor-default"
              } p-0.5`}
            >
              {Array.from({ length: ROWS }).map((_, r) => {
                const disc = board[c]?.[r] ?? null;
                return (
                  <div
                    key={r}
                    className="aspect-square rounded-full bg-[#0b1c3d] flex items-center justify-center"
                  >
                    {disc && (
                      <motion.div
                        initial={{ y: -220, opacity: 0.6 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 24 }}
                        className="w-[85%] h-[85%] rounded-full shadow-inner"
                        style={{ backgroundColor: DISC_COLOR[disc] }}
                      />
                    )}
                  </div>
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
}

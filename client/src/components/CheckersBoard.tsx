import { useState } from "react";
import { motion } from "framer-motion";

export type CheckerColor = "R" | "B";
export interface CheckerPiece {
  color: CheckerColor;
  king: boolean;
}

interface Props {
  board: (CheckerPiece | null)[]; // length 64, row-major, row 0 = top
  legalTargets?: number[]; // squares the currently selected piece could move to (optional highlighting)
  onMove?: (from: number, to: number) => void;
  canPlay: boolean;
  myColor?: CheckerColor | null;
}

const PIECE_COLOR: Record<CheckerColor, string> = { R: "#dc2626", B: "#1f2937" };
const RING_COLOR: Record<CheckerColor, string> = { R: "#fecaca", B: "#9ca3af" };

export default function CheckersBoard({ board, onMove, canPlay }: Props) {
  const [selected, setSelected] = useState<number | null>(null);

  function handleClick(square: number) {
    if (!canPlay) return;
    const piece = board[square];
    if (selected === null) {
      if (piece) setSelected(square);
      return;
    }
    if (square === selected) {
      setSelected(null);
      return;
    }
    if (piece) {
      setSelected(square); // switch selection to another of your pieces
      return;
    }
    onMove?.(selected, square);
    setSelected(null);
  }

  return (
    <div className="grid grid-cols-8 w-full max-w-[480px] mx-auto aspect-square rounded-lg overflow-hidden shadow-xl border-4 border-[#5c3a21]">
      {Array.from({ length: 64 }).map((_, square) => {
        const row = Math.floor(square / 8);
        const col = square % 8;
        const dark = (row + col) % 2 === 1;
        const piece = board[square];
        const isSelected = selected === square;
        return (
          <button
            key={square}
            onClick={() => handleClick(square)}
            className="relative flex items-center justify-center aspect-square"
            style={{ backgroundColor: dark ? "#7a4a2a" : "#e8c99b" }}
          >
            {isSelected && <div className="absolute inset-0 ring-4 ring-gold ring-inset" />}
            {piece && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="w-[78%] h-[78%] rounded-full flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: PIECE_COLOR[piece.color],
                  boxShadow: `inset 0 0 0 3px ${RING_COLOR[piece.color]}`,
                }}
              >
                {piece.king && <span className="text-yellow-300 text-lg font-black">♛</span>}
              </motion.div>
            )}
          </button>
        );
      })}
    </div>
  );
}

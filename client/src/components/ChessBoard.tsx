import { useState } from "react";
import { motion } from "framer-motion";

export type PieceColor = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
export interface ChessPiece {
  color: PieceColor;
  type: PieceType;
}

interface Props {
  board: (ChessPiece | null)[]; // length 64, row 0 = rank 8, col 0 = file a
  onMove?: (from: number, to: number, promotion?: "q" | "r" | "b" | "n") => void;
  canPlay: boolean;
  myColor?: PieceColor | null;
}

const UNICODE: Record<PieceColor, Record<PieceType, string>> = {
  w: { p: "♙", n: "♘", b: "♗", r: "♖", q: "♕", k: "♔" },
  b: { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚" },
};

const PROMOTION_CHOICES: { id: "q" | "r" | "b" | "n"; label: string }[] = [
  { id: "q", label: "Queen" },
  { id: "r", label: "Rook" },
  { id: "b", label: "Bishop" },
  { id: "n", label: "Knight" },
];

export default function ChessBoard({ board, onMove, canPlay, myColor }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: number; to: number } | null>(null);

  const flipped = myColor === "b";
  const displaySquares = flipped ? [...Array(64).keys()].reverse() : [...Array(64).keys()];

  function handleClick(square: number) {
    if (!canPlay || pendingPromotion) return;
    const piece = board[square];
    if (selected === null) {
      if (piece && (!myColor || piece.color === myColor)) setSelected(square);
      return;
    }
    if (square === selected) {
      setSelected(null);
      return;
    }
    if (piece && myColor && piece.color === myColor) {
      setSelected(square);
      return;
    }
    const movingPiece = board[selected];
    const toRow = Math.floor(square / 8);
    if (movingPiece?.type === "p" && (toRow === 0 || toRow === 7)) {
      setPendingPromotion({ from: selected, to: square });
      setSelected(null);
      return;
    }
    onMove?.(selected, square);
    setSelected(null);
  }

  function choosePromotion(piece: "q" | "r" | "b" | "n") {
    if (pendingPromotion) onMove?.(pendingPromotion.from, pendingPromotion.to, piece);
    setPendingPromotion(null);
  }

  return (
    <div className="relative w-full max-w-[480px] mx-auto">
      <div className="grid grid-cols-8 aspect-square rounded-lg overflow-hidden shadow-xl border-4 border-[#3a2a1a]">
        {displaySquares.map((square) => {
          const row = Math.floor(square / 8);
          const col = square % 8;
          const dark = (row + col) % 2 === 1;
          const piece = board[square];
          const isSelected = selected === square;
          return (
            <button
              key={square}
              onClick={() => handleClick(square)}
              className="relative flex items-center justify-center aspect-square text-3xl md:text-4xl"
              style={{ backgroundColor: dark ? "#769656" : "#eeeed2" }}
            >
              {isSelected && <div className="absolute inset-0 ring-4 ring-gold ring-inset" />}
              {piece && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 20 }}
                  className="drop-shadow-md select-none"
                  style={{ color: piece.color === "w" ? "#f8fafc" : "#111827" }}
                >
                  {UNICODE[piece.color][piece.type]}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      {pendingPromotion && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg">
          <div className="bg-[#1f2937] rounded-xl p-4 flex gap-2">
            {PROMOTION_CHOICES.map((c) => (
              <button
                key={c.id}
                onClick={() => choosePromotion(c.id)}
                className="px-3 py-2 rounded-lg bg-white/10 hover:bg-gold hover:text-black text-sm font-medium transition"
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

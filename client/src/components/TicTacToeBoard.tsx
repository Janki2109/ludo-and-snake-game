import { motion } from "framer-motion";

export type Mark = "X" | "O";

interface Props {
  board: (Mark | null)[];
  onCellClick?: (cell: number) => void;
  canPlay: boolean;
  winningMark?: Mark | null;
}

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findWinningLine(board: (Mark | null)[]): number[] | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return line;
  }
  return null;
}

export default function TicTacToeBoard({ board, onCellClick, canPlay }: Props) {
  const winningLine = findWinningLine(board);

  return (
    <div className="grid grid-cols-3 gap-2 w-full max-w-[380px] mx-auto aspect-square">
      {board.map((mark, i) => {
        const empty = mark === null;
        const clickable = canPlay && empty;
        const highlighted = winningLine?.includes(i);
        return (
          <button
            key={i}
            onClick={() => clickable && onCellClick?.(i)}
            disabled={!clickable}
            className={`relative rounded-xl flex items-center justify-center text-5xl font-black transition
              ${highlighted ? "bg-gold/30 ring-2 ring-gold" : "bg-white/10"}
              ${clickable ? "hover:bg-white/20 cursor-pointer" : "cursor-default"}`}
          >
            {mark && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className={mark === "X" ? "text-sky-400" : "text-rose-400"}
              >
                {mark}
              </motion.span>
            )}
          </button>
        );
      })}
    </div>
  );
}

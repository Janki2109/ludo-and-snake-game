import { motion } from "framer-motion";

interface Props {
  cards: string[];
  revealed: boolean[];
  matchedBy: (string | null)[];
  colorFor: (playerId: string) => string;
  onFlip?: (index: number) => void;
  canPlay: boolean;
}

export default function MemoryMatchBoard({ cards, revealed, matchedBy, colorFor, onFlip, canPlay }: Props) {
  return (
    <div className="grid grid-cols-4 gap-2 md:gap-3 w-full max-w-[420px] mx-auto">
      {cards.map((symbol, i) => {
        const faceUp = revealed[i];
        const matchedPlayer = matchedBy[i];
        const clickable = canPlay && !faceUp;
        return (
          <button
            key={i}
            onClick={() => clickable && onFlip?.(i)}
            disabled={!clickable}
            className="relative aspect-square"
            style={{ perspective: 600 }}
          >
            <motion.div
              className="relative w-full h-full"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: faceUp ? 180 : 0 }}
              transition={{ duration: 0.35 }}
            >
              <div
                className="absolute inset-0 rounded-xl bg-gradient-to-br from-teal-800 to-teal-950 border border-white/10 flex items-center justify-center text-2xl"
                style={{ backfaceVisibility: "hidden" }}
              >
                ❓
              </div>
              <div
                className="absolute inset-0 rounded-xl flex items-center justify-center text-3xl bg-cream"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  boxShadow: matchedPlayer ? `inset 0 0 0 3px ${colorFor(matchedPlayer)}` : undefined,
                  opacity: matchedPlayer ? 0.6 : 1,
                }}
              >
                {symbol}
              </div>
            </motion.div>
          </button>
        );
      })}
    </div>
  );
}

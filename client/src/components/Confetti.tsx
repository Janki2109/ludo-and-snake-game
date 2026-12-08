import { motion } from "framer-motion";
import { useMemo } from "react";

const COLORS = ["#f5c542", "#e23b3b", "#2fa84f", "#2b6fe0", "#ffffff"];

export default function Confetti({ active }: { active: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2 + Math.random() * 1.5,
        color: COLORS[i % COLORS.length],
        rotate: Math.random() * 360,
        size: 6 + Math.random() * 6,
      })),
    [active]
  );

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ top: "-5%", left: `${p.left}%`, opacity: 1, rotate: 0 }}
          animate={{ top: "105%", rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }}
          style={{
            position: "absolute",
            width: p.size,
            height: p.size * 1.6,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}

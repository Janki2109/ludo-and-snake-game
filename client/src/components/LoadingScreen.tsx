import { motion } from "framer-motion";
import { IMAGES } from "../assets/gameImages";

interface Props {
  message?: string;
}

/** Branded loading screen using both game mascots, shown briefly on auth
 * bootstrap and while a room connection is being established. */
export default function LoadingScreen({ message = "Loading..." }: Props) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0f1a] bg-radial-glow gap-6">
      <div className="flex items-center gap-4">
        <motion.img
          src={IMAGES.ludoCard}
          alt=""
          aria-hidden
          className="w-16 h-16 rounded-2xl shadow-xl shadow-black/40 ring-2 ring-white/10"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative">
          <div className="absolute -inset-2 rounded-full bg-ludogreen/40 blur-xl motion-safe:animate-float-slow" />
          <motion.img
            src={IMAGES.mainSnake}
            alt=""
            aria-hidden
            className="relative w-16 h-16 object-cover rounded-2xl shadow-xl shadow-black/40 ring-2 ring-ludogreen/50"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
          />
        </div>
      </div>
      <p className="text-white/60 text-sm tracking-wide">{message}</p>
    </div>
  );
}

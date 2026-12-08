import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { IMAGES } from "../assets/gameImages";
import TiltCard from "../components/TiltCard";

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0b0f1a]">
      {/* ---- Hero: cinematic environment ---- */}
      <section className="relative min-h-[100svh] overflow-hidden">
        <img
          src={IMAGES.appBackground}
          alt=""
          aria-hidden
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover scale-110 motion-safe:animate-[float-slow_14s_ease-in-out_infinite]"
        />
        {/* readability + atmosphere overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-[#0b0f1a]" />
        <div className="absolute inset-0 bg-radial-glow" />

        {/* Flying birds drifting across the scene, edges feathered via mask so the
            rectangular source photos don't show hard box edges. */}
        <img
          src={IMAGES.birds2}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute top-[14%] left-0 w-40 md:w-56 opacity-80 motion-safe:animate-drift-right"
          style={{ maskImage: "radial-gradient(ellipse, black 55%, transparent 80%)", WebkitMaskImage: "radial-gradient(ellipse, black 55%, transparent 80%)" }}
        />
        <img
          src={IMAGES.bireds}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute top-[32%] left-0 w-32 md:w-44 opacity-70 motion-safe:animate-drift-left"
          style={{
            animationDelay: "4s",
            maskImage: "radial-gradient(ellipse, black 55%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse, black 55%, transparent 80%)",
          }}
        />

        {/* Dinosaur character, kept clear of nav/buttons, white backdrop dropped via multiply blend */}
        <img
          src={IMAGES.dino2}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute bottom-0 right-[-2%] w-56 md:w-80 opacity-90 motion-safe:animate-float"
          style={{ mixBlendMode: "multiply" }}
        />

        <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
          <div className="flex items-center gap-2 text-xl font-bold">
            <span className="text-gold">◆</span> Ludo Arena
          </div>
          <div className="flex gap-3">
            <Link
              to="/auth"
              className="px-4 py-2 rounded-full text-sm font-medium border border-white/20 bg-white/5 backdrop-blur hover:border-gold transition"
            >
              Sign in
            </Link>
            <Link
              to="/lobby"
              className="px-4 py-2 rounded-full text-sm font-semibold bg-gold text-black shadow-lg shadow-gold/30 hover:brightness-110 transition"
            >
              Play Now
            </Link>
          </div>
        </nav>

        <header className="relative z-10 text-center max-w-3xl mx-auto px-6 pt-20 pb-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-5xl md:text-6xl font-extrabold leading-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
          >
            Multiplayer board games,{" "}
            <span className="bg-gradient-to-r from-gold to-ludored bg-clip-text text-transparent">
              a real adventure with friends
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 text-lg text-white/80"
          >
            Create a room, share the link, and play real-time Ludo or Snakes &amp; Ladders with
            people on any computer, anywhere.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-10 flex justify-center gap-4"
          >
            <Link
              to="/lobby"
              className="px-8 py-3 rounded-full font-semibold bg-gold text-black shadow-lg shadow-gold/30 hover:scale-105 transition"
            >
              Play With Friends
            </Link>
          </motion.div>
        </header>
      </section>

      {/* ---- Prehistoric adventure strip ---- */}
      <section className="relative py-16 overflow-hidden">
        <img src={IMAGES.dinoAdventureBg} alt="" aria-hidden loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-[#0b0f1a]/70" />

        <img
          src={IMAGES.snake1}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute left-[6%] bottom-0 w-24 md:w-36 rounded-xl shadow-2xl opacity-90 motion-safe:animate-sway origin-bottom"
        />
        <img
          src={IMAGES.snake2}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute right-[8%] top-6 w-20 md:w-32 rounded-xl shadow-2xl opacity-90 motion-safe:animate-float-slow"
          style={{ animationDelay: "1.5s" }}
        />

        <div className="relative z-10 max-w-2xl mx-auto text-center px-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">An adventure-themed arena</h2>
          <p className="text-white/70">
            Every room, every roll, every chase down the board — set in a world built to feel alive, not just a flat grid.
          </p>
        </div>
      </section>

      {/* ---- Game selection cards ---- */}
      <section className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-8 py-20">
        <TiltCard className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 group">
          <div className="p-8">
            <div className="flex items-center gap-4 mb-5">
              <img
                src={IMAGES.ludoCard}
                alt="Ludo"
                loading="lazy"
                className="w-20 h-20 rounded-2xl shadow-xl shadow-black/40 ring-2 ring-white/10"
              />
              <div>
                <h3 className="text-2xl font-bold">Ludo</h3>
                <p className="text-white/60 text-sm">Classic 4-color race to home</p>
              </div>
            </div>
            <p className="text-white/70 mb-6">2-4 players. Real dice, real captures, real friends.</p>
            <Link
              to="/lobby?game=ludo"
              className="inline-block px-5 py-2 rounded-full bg-white text-black font-semibold hover:scale-105 transition"
            >
              Play Ludo
            </Link>
          </div>
        </TiltCard>

        <TiltCard className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 group">
          <div className="p-8">
            <div className="flex items-center gap-4 mb-5">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full bg-ludogreen/40 blur-xl motion-safe:animate-float-slow" />
                <img
                  src={IMAGES.mainSnake}
                  alt="Snakes & Ladders mascot"
                  loading="lazy"
                  className="relative w-20 h-20 object-cover rounded-2xl shadow-xl shadow-black/40 ring-2 ring-ludogreen/50"
                />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Snakes &amp; Ladders</h3>
                <p className="text-white/60 text-sm">Climb, dodge, race to 100</p>
              </div>
            </div>
            <img
              src={IMAGES.snakeLaddersCard}
              alt=""
              aria-hidden
              loading="lazy"
              className="w-16 h-16 float-right ml-4 mb-2 rounded-xl shadow-lg"
            />
            <p className="text-white/70 mb-6">2-4 players. Ladders lift you up, snakes bring you down.</p>
            <Link
              to="/lobby?game=snakes_ladders"
              className="inline-block px-5 py-2 rounded-full bg-white text-black font-semibold hover:scale-105 transition"
            >
              Play Snakes &amp; Ladders
            </Link>
          </div>
        </TiltCard>
      </section>

      <footer className="text-center text-white/40 text-sm pb-10">
        Built for real-time, server-validated multiplayer. No fake moves, no local-only play.
      </footer>
    </div>
  );
}

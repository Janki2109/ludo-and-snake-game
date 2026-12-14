import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { apiGet } from "../lib/api";
import { IMAGES } from "../assets/gameImages";
import TiltCard from "../components/TiltCard";

interface LeaderRow {
  username: string;
  totalMatches: number;
  totalWins: number;
}

interface GameCard {
  id: string;
  title: string;
  tagline: string;
  players: string;
  theme: string; // tailwind gradient classes
  image?: string;
  comingSoon?: boolean;
  art: ReactNode;
}

const GAMES: GameCard[] = [
  {
    id: "ludo",
    title: "Ludo",
    tagline: "Classic 4-color race to home",
    players: "2-4 players",
    theme: "from-amber-500/30 to-ludored/30",
    image: IMAGES.ludoCard,
    art: null,
  },
  {
    id: "snakes_ladders",
    title: "Snakes & Ladders",
    tagline: "Climb, dodge, race to 100",
    players: "2-4 players",
    theme: "from-ludogreen/30 to-teal-800/40",
    image: IMAGES.mainSnake,
    art: null,
  },
  {
    id: "chess",
    title: "Chess",
    tagline: "Full rules: castling, en passant, checkmate",
    players: "2 players",
    theme: "from-zinc-500/30 to-gold/20",
    art: (
      <div className="text-6xl leading-none select-none grid grid-cols-2 gap-1 text-cream/90">
        <span>♔</span>
        <span>♞</span>
      </div>
    ),
  },
  {
    id: "checkers",
    title: "Checkers",
    tagline: "Mandatory captures, king me",
    players: "2 players",
    theme: "from-ludored/30 to-zinc-700/30",
    art: (
      <div className="grid grid-cols-4 grid-rows-2 w-20 h-10 rounded overflow-hidden shadow-lg">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={(Math.floor(i / 4) + i) % 2 === 0 ? "bg-[#e8c99b]" : "bg-[#7a4a2a]"} />
        ))}
      </div>
    ),
  },
  {
    id: "connect_four",
    title: "Connect Four",
    tagline: "Four in a row wins it",
    players: "2 players",
    theme: "from-ludoblue/30 to-ludoyellow/20",
    art: (
      <div className="flex gap-1 bg-ludoblue/80 p-1.5 rounded-lg shadow-lg">
        {["#ef4444", "#facc15", "#ef4444"].map((c, i) => (
          <span key={i} className="w-4 h-4 rounded-full" style={{ backgroundColor: c }} />
        ))}
      </div>
    ),
  },
  {
    id: "tic_tac_toe",
    title: "Tic Tac Toe",
    tagline: "Quick 3x3 classic duels",
    players: "2 players",
    theme: "from-teal-800/40 to-coral/20",
    art: (
      <div className="grid grid-cols-3 grid-rows-3 w-16 h-16 gap-0.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="bg-cream/20 rounded-[2px] flex items-center justify-center text-[10px] font-black text-cream">
            {i === 0 || i === 4 || i === 8 ? "X" : i === 2 || i === 6 ? "O" : ""}
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "carrom",
    title: "Carrom",
    tagline: "Physics-based striker & coins",
    players: "2-4 players",
    theme: "from-zinc-600/30 to-zinc-800/30",
    comingSoon: true,
    art: <div className="text-5xl">🎯</div>,
  },
  {
    id: "memory_match",
    title: "Memory Match",
    tagline: "Flip, remember, pair them up",
    players: "2-4 players",
    theme: "from-coral/20 to-teal-800/30",
    comingSoon: true,
    art: <div className="text-5xl">🃏</div>,
  },
];

export default function Landing() {
  const { user } = useAuth();
  const [joinCode, setJoinCode] = useState("");
  const [board, setBoard] = useState<LeaderRow[]>([]);

  useEffect(() => {
    apiGet<LeaderRow[]>("/api/profile/leaderboard")
      .then((rows) => setBoard(rows.slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-[#1c2b26]">
      {/* ---- Hero: cinematic fantasy environment ---- */}
      <section className="relative min-h-[100svh] overflow-hidden">
        <img
          src={IMAGES.appBackground}
          alt=""
          aria-hidden
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover scale-110 motion-safe:animate-[float-slow_14s_ease-in-out_infinite]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-teal-950/70 via-teal-950/50 to-cream" />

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
        <img
          src={IMAGES.dino2}
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute bottom-0 right-[-2%] w-56 md:w-80 opacity-90 motion-safe:animate-float"
          style={{ mixBlendMode: "multiply" }}
        />

        {/* Glass navigation */}
        <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
          <div className="flex items-center gap-2 text-xl font-bold text-white drop-shadow">
            <span className="text-gold">◆</span> GameVerse
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/profile"
                className="px-4 py-2 rounded-full text-sm font-medium border border-white/30 bg-white/10 backdrop-blur-md text-white hover:border-gold transition"
              >
                {user.username}
              </Link>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 rounded-full text-sm font-medium border border-white/30 bg-white/10 backdrop-blur-md text-white hover:border-gold transition"
              >
                Sign in
              </Link>
            )}
            <Link
              to="/lobby"
              className="px-4 py-2 rounded-full text-sm font-semibold bg-gold text-black shadow-lg shadow-gold/30 hover:brightness-110 transition"
            >
              Play Now
            </Link>
          </div>
        </nav>

        <header className="relative z-10 text-center max-w-3xl mx-auto px-6 pt-16 pb-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-5xl md:text-6xl font-extrabold leading-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
          >
            Your World. Your Games.{" "}
            <span className="bg-gradient-to-r from-gold to-coral bg-clip-text text-transparent">Your Friends.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 text-lg text-white/85"
          >
            Create a room, share the link, and play real-time board games with people on any
            computer, anywhere — server-validated, no fake moves.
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
              Play Now
            </Link>
            <Link
              to="/lobby"
              className="px-8 py-3 rounded-full font-semibold border border-white/40 bg-white/10 backdrop-blur-md text-white hover:scale-105 transition"
            >
              Play With Friends
            </Link>
          </motion.div>
        </header>
      </section>

      {/* ---- Create / Join section ---- */}
      <section className="relative -mt-8 z-10 max-w-3xl mx-auto px-6">
        <div className="bg-white/70 backdrop-blur-md border border-white/60 rounded-2xl p-6 shadow-xl grid sm:grid-cols-2 gap-4">
          <Link
            to="/lobby"
            className="flex flex-col items-center justify-center gap-2 py-6 rounded-xl bg-teal-900 text-cream font-semibold hover:brightness-110 transition"
          >
            <span className="text-2xl">＋</span>
            Create a Room
          </Link>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim()) window.location.assign(`/room/${joinCode.trim().toUpperCase()}`);
            }}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-teal-900/30"
          >
            <label className="text-sm text-teal-900/70 font-medium">Join with a room code</label>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="ABC123"
                className="px-3 py-2 rounded-lg border border-teal-900/20 bg-white text-center uppercase tracking-widest font-semibold outline-none focus:border-gold w-32"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-coral text-white font-semibold hover:brightness-110 transition">
                Join
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ---- Eight game cards ---- */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center mb-2 text-teal-950">Eight worlds to play in</h2>
        <p className="text-center text-teal-900/60 mb-10">Every game has its own board, its own rules, and real opponents.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GAMES.map((g) => (
            <TiltCard key={g.id} className="relative rounded-2xl overflow-hidden shadow-lg">
              <div className={`relative bg-gradient-to-br ${g.theme} bg-teal-900 p-5 h-full flex flex-col`}>
                <div className="h-24 flex items-center justify-center mb-4">
                  {g.image ? (
                    <img src={g.image} alt={g.title} loading="lazy" className="w-20 h-20 rounded-2xl object-cover shadow-xl ring-2 ring-white/20" />
                  ) : (
                    g.art
                  )}
                </div>
                <h3 className="text-lg font-bold text-white">{g.title}</h3>
                <p className="text-white/70 text-xs mt-1 flex-1">{g.tagline}</p>
                <p className="text-white/50 text-[11px] mb-3">{g.players}</p>
                {g.comingSoon ? (
                  <span className="inline-block text-center px-4 py-2 rounded-full bg-white/10 text-white/60 text-xs font-semibold cursor-not-allowed">
                    Coming Soon
                  </span>
                ) : (
                  <Link
                    to={`/lobby?game=${g.id}`}
                    className="inline-block text-center px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:scale-105 transition"
                  >
                    Play {g.title}
                  </Link>
                )}
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* ---- Leaderboard ---- */}
      <section className="max-w-3xl mx-auto px-6 pb-20">
        <div className="bg-teal-950 rounded-2xl p-6 shadow-xl text-cream">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Top Players</h2>
            <Link to="/profile" className="text-sm text-gold hover:underline">
              View full leaderboard →
            </Link>
          </div>
          {board.length > 0 ? (
            <ul className="space-y-2">
              {board.map((row, i) => (
                <li key={row.username} className="flex items-center justify-between bg-white/5 rounded-lg px-4 py-2">
                  <span className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-gold text-black text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    {row.username}
                  </span>
                  <span className="text-cream/60 text-sm">
                    {row.totalWins} wins · {row.totalMatches} matches
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-cream/50 text-sm">No matches played yet — be the first on the board.</p>
          )}
        </div>
      </section>

      <footer className="text-center text-teal-900/50 text-sm pb-10">
        Built for real-time, server-validated multiplayer. No fake moves, no local-only play.
      </footer>
    </div>
  );
}

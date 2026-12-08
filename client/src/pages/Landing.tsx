import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const GAME_CARDS = [
  {
    title: "Ludo",
    desc: "The classic 4-color race to home. 2-4 players, real dice, real captures.",
    gradient: "from-ludored via-ludoyellow to-ludoblue",
    to: "/lobby?game=ludo",
  },
  {
    title: "Snakes & Ladders",
    desc: "Climb ladders, dodge snakes, race to square 100 against your friends.",
    gradient: "from-ludogreen via-emerald-400 to-ludoblue",
    to: "/lobby?game=snakes_ladders",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-radial-glow overflow-x-hidden">
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 text-xl font-bold">
          <span className="text-gold">◆</span> Ludo Arena
        </div>
        <div className="flex gap-3">
          <Link to="/auth" className="px-4 py-2 rounded-full text-sm font-medium border border-white/20 hover:border-gold transition">
            Sign in
          </Link>
          <Link to="/lobby" className="px-4 py-2 rounded-full text-sm font-semibold bg-gold text-black hover:brightness-110 transition">
            Play Now
          </Link>
        </div>
      </nav>

      <header className="text-center max-w-3xl mx-auto px-6 pt-16 pb-20">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl md:text-6xl font-extrabold leading-tight"
        >
          Multiplayer board games,{" "}
          <span className="bg-gradient-to-r from-gold to-ludored bg-clip-text text-transparent">live with friends</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-6 text-lg text-white/70"
        >
          Create a room, share the link, and play real-time Ludo or Snakes &amp; Ladders with
          people on any computer, anywhere.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex justify-center gap-4"
        >
          <Link to="/lobby" className="px-8 py-3 rounded-full font-semibold bg-gold text-black shadow-lg shadow-gold/30 hover:scale-105 transition">
            Play With Friends
          </Link>
        </motion.div>
      </header>

      <section className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-6 pb-20">
        {GAME_CARDS.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="relative rounded-2xl p-8 bg-white/5 backdrop-blur border border-white/10 overflow-hidden group"
          >
            <div className={`absolute inset-0 opacity-20 bg-gradient-to-br ${card.gradient} group-hover:opacity-30 transition`} />
            <h3 className="relative text-2xl font-bold mb-2">{card.title}</h3>
            <p className="relative text-white/70 mb-6">{card.desc}</p>
            <Link to={card.to} className="relative inline-block px-5 py-2 rounded-full bg-white text-black font-semibold hover:scale-105 transition">
              Play {card.title}
            </Link>
          </motion.div>
        ))}
      </section>

      <footer className="text-center text-white/40 text-sm pb-10">
        Built for real-time, server-validated multiplayer. No fake moves, no local-only play.
      </footer>
    </div>
  );
}

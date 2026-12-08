import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { apiPost } from "../lib/api";

type GameType = "ludo" | "snakes_ladders";
type Mode = "online" | "bot" | "local";
type Difficulty = "easy" | "medium" | "hard";

export default function Lobby() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [gameType, setGameType] = useState<GameType>((params.get("game") as GameType) || "ludo");
  const [mode, setMode] = useState<Mode>("online");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPrivate, setIsPrivate] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [localNames, setLocalNames] = useState<string[]>(["Player 2", "Player 3", "Player 4"]);
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createRoom() {
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ code: string }>(
        "/api/rooms",
        {
          gameType,
          mode,
          isPrivate,
          maxPlayers,
          avatar: user?.avatar || "avatar-1",
          difficulty: mode === "bot" ? difficulty : undefined,
          localNames: mode === "local" ? localNames.slice(0, maxPlayers - 1) : undefined,
        },
        token!
      );
      navigate(`/room/${data.code}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function joinRoom() {
    if (!joinCode.trim()) return;
    navigate(`/room/${joinCode.trim().toUpperCase()}`);
  }

  return (
    <div className="min-h-screen bg-radial-glow px-4 py-10">
      <div className="max-w-xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">
            <span className="text-gold">◆</span> Play
          </h1>
          <div className="flex gap-3 text-sm">
            <span className="text-white/60">Hi, {user?.username}</span>
            <button onClick={logout} className="text-white/60 hover:text-gold">
              Logout
            </button>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
          <h2 className="font-semibold mb-4">Create a game</h2>

          <div className="flex gap-3 mb-4">
            {(["ludo", "snakes_ladders"] as GameType[]).map((g) => (
              <button
                key={g}
                onClick={() => setGameType(g)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition ${
                  gameType === g ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/70"
                }`}
              >
                {g === "ludo" ? "Ludo" : "Snakes & Ladders"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {(
              [
                { id: "online", label: "With Friends" },
                { id: "bot", label: "Vs Computer" },
                { id: "local", label: "Local / Pass-device" },
              ] as { id: Mode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`py-2 rounded-lg text-xs font-medium border transition ${
                  mode === m.id ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/70"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mb-4">
            <label className="text-sm text-white/70">
              {mode === "bot" ? "You + bots" : "Number of players"}
            </label>
            <div className="flex gap-2">
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setMaxPlayers(n)}
                  className={`w-9 h-9 rounded-full text-sm font-semibold border transition ${
                    maxPlayers === n ? "border-gold bg-gold text-black" : "border-white/20 text-white/70"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {mode === "bot" && (
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm text-white/70">Bot difficulty</label>
              <div className="flex gap-2">
                {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border capitalize transition ${
                      difficulty === d ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/70"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "local" && (
            <div className="mb-4 space-y-2">
              <label className="text-sm text-white/70">Other players (same device)</label>
              {Array.from({ length: maxPlayers - 1 }).map((_, i) => (
                <input
                  key={i}
                  value={localNames[i]}
                  onChange={(e) => {
                    const next = [...localNames];
                    next[i] = e.target.value;
                    setLocalNames(next);
                  }}
                  placeholder={`Player ${i + 2} name`}
                  className="w-full px-3 py-1.5 rounded bg-black/30 border border-white/10 text-sm outline-none focus:border-gold"
                />
              ))}
            </div>
          )}

          {mode === "online" && (
            <div className="flex items-center justify-between mb-5">
              <label className="text-sm text-white/70">Private room (link only)</label>
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            </div>
          )}

          {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

          <button
            onClick={createRoom}
            disabled={busy}
            className="w-full py-2 rounded-lg bg-gold text-black font-semibold hover:brightness-110 transition disabled:opacity-50"
          >
            {mode === "online" ? "Create Room" : mode === "bot" ? "Play vs Computer" : "Start Local Game"}
          </button>
        </div>

        {mode === "online" && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Join with a room code</h2>
            <div className="flex gap-3">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="ROOM CODE"
                className="flex-1 px-4 py-2 rounded-lg bg-black/30 border border-white/10 outline-none focus:border-gold uppercase"
              />
              <button onClick={joinRoom} className="px-5 py-2 rounded-lg border border-white/20 hover:border-gold transition">
                Join
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useAuth } from "../lib/AuthContext";
import { apiGet } from "../lib/api";

interface Profile {
  username: string;
  totalMatches: number;
  totalWins: number;
  recentMatches: { gameType: string; roomCode: string; color: string; placement: number | null }[];
}

interface LeaderRow {
  username: string;
  totalMatches: number;
  totalWins: number;
}

export default function ProfilePage() {
  const { token } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [board, setBoard] = useState<LeaderRow[]>([]);

  useEffect(() => {
    if (!token) return;
    apiGet<Profile>("/api/profile/me", token).then(setProfile).catch(() => {});
    apiGet<LeaderRow[]>("/api/profile/leaderboard").then(setBoard).catch(() => {});
  }, [token]);

  return (
    <div className="min-h-screen bg-radial-glow px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        {profile && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h1 className="text-xl font-bold mb-4">{profile.username}</h1>
            <div className="flex gap-6 mb-4 text-sm">
              <div>
                <div className="text-2xl font-bold text-gold">{profile.totalMatches}</div>
                <div className="text-white/50">Matches</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-gold">{profile.totalWins}</div>
                <div className="text-white/50">Wins</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-gold">
                  {profile.totalMatches ? Math.round((profile.totalWins / profile.totalMatches) * 100) : 0}%
                </div>
                <div className="text-white/50">Win rate</div>
              </div>
            </div>
            <h2 className="text-sm font-semibold text-white/70 mb-2">Recent matches</h2>
            <ul className="text-sm space-y-1">
              {profile.recentMatches.map((m, i) => (
                <li key={i} className="flex justify-between text-white/70">
                  <span>{m.gameType === "ludo" ? "Ludo" : "Snakes & Ladders"} ({m.roomCode})</span>
                  <span>{m.placement === 1 ? "🏆 Won" : "Played"}</span>
                </li>
              ))}
              {profile.recentMatches.length === 0 && <li className="text-white/40">No matches yet.</li>}
            </ul>
          </div>
        )}

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Global Leaderboard</h2>
          <ol className="space-y-1 text-sm">
            {board.map((row, i) => (
              <li key={row.username} className="flex justify-between">
                <span>
                  {i + 1}. {row.username}
                </span>
                <span className="text-white/60">
                  {row.totalWins}W / {row.totalMatches}M
                </span>
              </li>
            ))}
            {board.length === 0 && <li className="text-white/40">No completed matches yet.</li>}
          </ol>
        </div>
      </div>
    </div>
  );
}

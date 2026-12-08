import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

interface LocationState {
  from?: { pathname: string; search?: string };
}

export default function AuthPage() {
  const { loginGuest, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const destination = state?.from ? `${state.from.pathname}${state.from.search ?? ""}` : "/lobby";
  const joiningRoomCode = state?.from?.pathname.startsWith("/room/") ? state.from.pathname.split("/room/")[1] : null;

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(username, password);
      } else {
        await register(username, email, password);
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGuest() {
    setBusy(true);
    setError(null);
    try {
      await loginGuest(username || undefined);
      navigate(destination, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-radial-glow px-4">
      <div className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur">
        <h1 className="text-2xl font-bold mb-2 text-center">
          <span className="text-gold">◆</span> Ludo Arena
        </h1>

        {joiningRoomCode && (
          <p className="text-center text-sm text-gold mb-4">
            You're joining room <span className="font-mono font-semibold">{joiningRoomCode}</span> — sign in or continue as
            guest to enter.
          </p>
        )}

        <div className="flex mb-6 bg-white/5 rounded-full p-1">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-full text-sm font-medium transition ${
                mode === m ? "bg-gold text-black" : "text-white/60"
              }`}
            >
              {m === "login" ? "Sign in" : "Register"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-2 rounded-lg bg-black/30 border border-white/10 outline-none focus:border-gold"
          />
          {mode === "register" && (
            <input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-black/30 border border-white/10 outline-none focus:border-gold"
            />
          )}
          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 rounded-lg bg-black/30 border border-white/10 outline-none focus:border-gold"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 rounded-lg bg-gold text-black font-semibold hover:brightness-110 transition disabled:opacity-50"
          >
            {mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="my-4 text-center text-white/40 text-xs">or</div>

        <button
          onClick={handleGuest}
          disabled={busy}
          className="w-full py-2 rounded-lg border border-white/20 hover:border-gold transition disabled:opacity-50"
        >
          {joiningRoomCode ? "Continue as Guest & Join Room" : "Continue as Guest"}
        </button>
      </div>
    </div>
  );
}

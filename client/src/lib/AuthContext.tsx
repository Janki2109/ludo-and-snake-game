import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiPost } from "./api";

export interface AuthUser {
  id: string;
  username: string;
  avatar: string;
  isGuest?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  loginGuest: (displayName?: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("ludo_auth");
    if (saved) {
      const parsed = JSON.parse(saved);
      setUser(parsed.user);
      setToken(parsed.token);
    }
    setLoading(false);
  }, []);

  function persist(user: AuthUser, token: string) {
    setUser(user);
    setToken(token);
    localStorage.setItem("ludo_auth", JSON.stringify({ user, token }));
  }

  async function loginGuest(displayName?: string) {
    const data = await apiPost<{ token: string; user: AuthUser }>("/api/auth/guest", { displayName });
    persist(data.user, data.token);
  }

  async function login(username: string, password: string) {
    const data = await apiPost<{ token: string; user: AuthUser }>("/api/auth/login", { username, password });
    persist(data.user, data.token);
  }

  async function register(username: string, email: string, password: string) {
    const data = await apiPost<{ token: string; user: AuthUser }>("/api/auth/register", { username, email, password });
    persist(data.user, data.token);
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem("ludo_auth");
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, loginGuest, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import Lobby from "./pages/Lobby";
import RoomPage from "./pages/RoomPage";
import ProfilePage from "./pages/ProfilePage";
import { useAuth } from "./lib/AuthContext";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/lobby"
        element={
          <Protected>
            <Lobby />
          </Protected>
        }
      />
      <Route
        path="/room/:code"
        element={
          <Protected>
            <RoomPage />
          </Protected>
        }
      />
      <Route
        path="/profile"
        element={
          <Protected>
            <ProfilePage />
          </Protected>
        }
      />
    </Routes>
  );
}

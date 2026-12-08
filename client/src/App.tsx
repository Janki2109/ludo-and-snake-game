import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import Lobby from "./pages/Lobby";
import RoomPage from "./pages/RoomPage";
import ProfilePage from "./pages/ProfilePage";
import { useAuth } from "./lib/AuthContext";
import LoadingScreen from "./components/LoadingScreen";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingScreen />;
  if (!user) {
    // Preserve the original destination (e.g. a room invite link) so a friend
    // who isn't signed in yet lands back on that exact room after auth,
    // instead of being dropped on the generic lobby.
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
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

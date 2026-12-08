import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { authRouter } from "./routes/auth.js";
import { profileRouter } from "./routes/profile.js";
import { roomsRouter } from "./routes/rooms.js";
import { registerSocketHandlers } from "./sockets/index.js";

const PORT = Number(process.env.PORT) || 4000;

// CLIENT_ORIGIN may be a single URL or a comma-separated list (e.g. a Render
// static site URL plus a custom domain). No localhost fallback in production —
// if it's unset there, every cross-origin request is rejected rather than
// silently allowing an unintended origin.
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin / server-to-server requests send no Origin header
  return allowedOrigins.includes(origin);
}

const app = express();
app.set("trust proxy", 1); // Render/most PaaS run behind a reverse proxy
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) callback(null, true);
      else callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);
app.use("/api/rooms", roomsRouter);

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) callback(null, true);
      else callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  },
});

registerSocketHandlers(io);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${PORT}`);
  console.log(`Allowed origins: ${allowedOrigins.join(", ")}`);
});

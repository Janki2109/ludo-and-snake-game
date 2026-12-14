import { Router } from "express";
import { z } from "zod";
import { verifyToken } from "../auth.js";
import { RoomManager } from "../rooms/RoomManager.js";

export const roomsRouter = Router();

function requireAuth(req: import("express").Request, res: import("express").Response) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const payload = verifyToken(header.slice(7));
  if (!payload) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return payload;
}

const createSchema = z.object({
  gameType: z.enum([
    "ludo",
    "snakes_ladders",
    "tic_tac_toe",
    "connect_four",
    "checkers",
    "chess",
    "memory_match",
    "carrom",
  ]),
  mode: z.enum(["online", "bot", "local"]).default("online"),
  isPrivate: z.boolean().default(true),
  maxPlayers: z.number().min(2).max(4).default(4),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  localNames: z.array(z.string().max(20)).max(3).optional(),
  avatar: z.string().default("avatar-1"),
});

roomsRouter.post("/", (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const room = RoomManager.createRoom({
    gameType: parsed.data.gameType,
    mode: parsed.data.mode,
    isPrivate: parsed.data.mode === "online" ? parsed.data.isPrivate : true,
    maxPlayers: parsed.data.maxPlayers,
    difficulty: parsed.data.difficulty,
    localNames: parsed.data.localNames,
    host: { id: auth.userId, username: auth.username, avatar: parsed.data.avatar },
  });

  res.json({ code: room.code, gameType: room.gameType, mode: room.mode, isPrivate: room.isPrivate });
});

roomsRouter.get("/public", (_req, res) => {
  const rooms = RoomManager.listPublicRooms().map((r) => ({
    code: r.code,
    gameType: r.gameType,
    players: r.players.length,
    maxPlayers: r.maxPlayers,
  }));
  res.json(rooms);
});

roomsRouter.get("/:code", (req, res) => {
  const room = RoomManager.getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json({
    code: room.code,
    gameType: room.gameType,
    mode: room.mode,
    status: room.status,
    players: room.players.length,
    maxPlayers: room.maxPlayers,
  });
});

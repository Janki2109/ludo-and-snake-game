import { Router } from "express";
import { prisma } from "../prisma.js";
import { verifyToken } from "../auth.js";

export const profileRouter = Router();

function getAuth(req: import("express").Request) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  return verifyToken(header.slice(7));
}

profileRouter.get("/me", async (req, res) => {
  const auth = getAuth(req);
  if (!auth) return res.status(401).json({ error: "Unauthorized" });

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    include: { matchesPlayed: { include: { match: true }, orderBy: { id: "desc" }, take: 20 } },
  });
  if (!user) return res.status(404).json({ error: "Not found" });

  res.json({
    id: user.id,
    username: user.username,
    avatar: user.avatar,
    isGuest: user.isGuest,
    totalMatches: user.totalMatches,
    totalWins: user.totalWins,
    recentMatches: user.matchesPlayed.map((mp) => ({
      gameType: mp.match.gameType,
      roomCode: mp.match.roomCode,
      color: mp.color,
      placement: mp.placement,
      finishedAt: mp.match.finishedAt,
    })),
  });
});

profileRouter.get("/leaderboard", async (_req, res) => {
  const top = await prisma.user.findMany({
    where: { totalMatches: { gt: 0 } },
    orderBy: [{ totalWins: "desc" }, { totalMatches: "desc" }],
    take: 50,
    select: { username: true, avatar: true, totalMatches: true, totalWins: true },
  });
  res.json(top);
});

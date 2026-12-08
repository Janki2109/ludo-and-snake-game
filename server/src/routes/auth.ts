import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { nanoid } from "nanoid";
import { prisma } from "../prisma.js";
import { signToken } from "../auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  username: z.string().min(3).max(20),
  email: z.string().email(),
  password: z.string().min(6),
});

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });
  if (existing) {
    return res.status(409).json({ error: "Username or email already taken" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { username, email, passwordHash },
  });

  const token = signToken({ userId: user.id, username: user.username, isGuest: false });
  res.json({ token, user: { id: user.id, username: user.username, avatar: user.avatar } });
});

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { username, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = signToken({ userId: user.id, username: user.username, isGuest: false });
  res.json({ token, user: { id: user.id, username: user.username, avatar: user.avatar } });
});

const guestSchema = z.object({
  displayName: z.string().min(2).max(20).optional(),
});

authRouter.post("/guest", async (req, res) => {
  const parsed = guestSchema.safeParse(req.body);
  const base = parsed.success && parsed.data.displayName ? parsed.data.displayName : "Guest";
  const username = `${base}-${nanoid(5)}`;

  const user = await prisma.user.create({
    data: { username, isGuest: true },
  });

  const token = signToken({ userId: user.id, username: user.username, isGuest: true });
  res.json({ token, user: { id: user.id, username: user.username, avatar: user.avatar, isGuest: true } });
});

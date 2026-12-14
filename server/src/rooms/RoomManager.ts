import { nanoid } from "nanoid";
import { createSLState, type SLState } from "../game/snakesLadders.js";
import { createLudoState, type LudoState, type LudoColor, ALL_COLORS } from "../game/ludo.js";
import { createTTTState, type TTTState } from "../game/ticTacToe.js";
import { createC4State, type C4State } from "../game/connectFour.js";
import { createCheckersState, type CheckersState } from "../game/checkers.js";
import { createChessState, type ChessState } from "../game/chess.js";
import { createMemoryMatchState, type MemoryMatchState } from "../game/memoryMatch.js";
import { createCarromState, type CarromState } from "../game/carrom.js";

export type GameType =
  | "ludo"
  | "snakes_ladders"
  | "tic_tac_toe"
  | "connect_four"
  | "checkers"
  | "chess"
  | "memory_match"
  | "carrom";
export type RoomMode = "online" | "bot" | "local";
export type BotDifficulty = "easy" | "medium" | "hard";

export interface RoomPlayer {
  id: string; // userId, or `bot-N` / `local-N`
  socketId: string | null;
  username: string;
  avatar: string;
  color: LudoColor | string;
  isHost: boolean;
  isBot: boolean;
  isLocal: boolean;
  difficulty?: BotDifficulty;
  ready: boolean;
  connected: boolean;
}

export interface Room {
  code: string;
  gameType: GameType;
  mode: RoomMode;
  isPrivate: boolean;
  maxPlayers: number;
  hostId: string;
  players: RoomPlayer[];
  status: "lobby" | "active" | "finished";
  gameState:
    | LudoState
    | SLState
    | TTTState
    | C4State
    | CheckersState
    | ChessState
    | MemoryMatchState
    | CarromState
    | null;
  chat: { username: string; message: string; at: number }[];
  createdAt: number;
}

const SL_COLORS = ["red", "blue", "green", "yellow"];
const C4_COLORS = ["red", "yellow"];
const CHECKERS_COLORS = ["red", "black"];
const CHESS_COLORS = ["white", "black"];

function colorPoolFor(gameType: GameType): string[] {
  if (gameType === "ludo") return ALL_COLORS;
  if (gameType === "connect_four") return C4_COLORS;
  if (gameType === "checkers") return CHECKERS_COLORS;
  if (gameType === "chess") return CHESS_COLORS;
  if (gameType === "carrom") return C4_COLORS; // white/black, reusing the 2-color pool
  return SL_COLORS; // snakes_ladders and memory_match share the 4-color pool
}

function colorFor(gameType: GameType, index: number): string {
  const pool = colorPoolFor(gameType);
  return pool[index % pool.length];
}

class RoomManagerImpl {
  private rooms = new Map<string, Room>();

  createRoom(opts: {
    gameType: GameType;
    mode: RoomMode;
    isPrivate: boolean;
    maxPlayers: number;
    difficulty?: BotDifficulty;
    localNames?: string[];
    host: { id: string; username: string; avatar: string };
  }): Room {
    let code = nanoid(6).toUpperCase();
    while (this.rooms.has(code)) code = nanoid(6).toUpperCase();

    const twoPlayerOnly: GameType[] = ["tic_tac_toe", "connect_four", "checkers", "chess", "carrom"];
    const hardCap = twoPlayerOnly.includes(opts.gameType) ? 2 : 4;
    const maxPlayers = Math.min(Math.max(opts.maxPlayers, 2), hardCap);

    const room: Room = {
      code,
      gameType: opts.gameType,
      mode: opts.mode,
      isPrivate: opts.isPrivate,
      maxPlayers,
      hostId: opts.host.id,
      players: [
        {
          id: opts.host.id,
          socketId: null,
          username: opts.host.username,
          avatar: opts.host.avatar,
          color: colorFor(opts.gameType, 0),
          isHost: true,
          isBot: false,
          isLocal: false,
          ready: false,
          connected: true,
        },
      ],
      status: "lobby",
      gameState: null,
      chat: [],
      createdAt: Date.now(),
    };

    if (opts.mode === "bot") {
      const botCount = maxPlayers - 1;
      for (let i = 0; i < botCount; i++) {
        room.players.push({
          id: `bot-${code}-${i}`,
          socketId: null,
          username: `Bot ${i + 1}`,
          avatar: "avatar-bot",
          color: colorFor(opts.gameType, i + 1),
          isHost: false,
          isBot: true,
          isLocal: false,
          difficulty: opts.difficulty ?? "medium",
          ready: true,
          connected: true,
        });
      }
    } else if (opts.mode === "local") {
      const names = opts.localNames ?? [];
      const seatCount = maxPlayers - 1;
      for (let i = 0; i < seatCount; i++) {
        room.players.push({
          id: `local-${code}-${i}`,
          socketId: null,
          username: names[i]?.trim() || `Player ${i + 2}`,
          avatar: "avatar-1",
          color: colorFor(opts.gameType, i + 1),
          isHost: false,
          isBot: false,
          isLocal: true,
          ready: true,
          connected: true,
        });
      }
    }

    this.rooms.set(code, room);
    return room;
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  listPublicRooms(): Room[] {
    return [...this.rooms.values()].filter((r) => !r.isPrivate && r.status === "lobby" && r.mode === "online");
  }

  joinRoom(code: string, player: { id: string; username: string; avatar: string }): Room | { error: string } {
    const room = this.getRoom(code);
    if (!room) return { error: "Room not found" };
    if (room.status !== "lobby") return { error: "Game already started" };

    const existing = room.players.find((p) => p.id === player.id);
    if (existing) {
      existing.connected = true;
      return room;
    }
    if (room.mode !== "online") return { error: "This room does not accept additional players" };
    if (room.players.length >= room.maxPlayers) return { error: "Room is full" };

    const usedColors = new Set(room.players.map((p) => p.color));
    const colorPool = colorPoolFor(room.gameType);
    const color = colorPool.find((c) => !usedColors.has(c)) ?? colorPool[room.players.length];

    room.players.push({
      id: player.id,
      socketId: null,
      username: player.username,
      avatar: player.avatar,
      color,
      isHost: false,
      isBot: false,
      isLocal: false,
      ready: false,
      connected: true,
    });
    return room;
  }

  setSocket(code: string, userId: string, socketId: string | null) {
    const room = this.getRoom(code);
    const player = room?.players.find((p) => p.id === userId);
    if (player) {
      player.socketId = socketId;
      player.connected = socketId !== null;
    }
  }

  setReady(code: string, userId: string, ready: boolean) {
    const room = this.getRoom(code);
    const player = room?.players.find((p) => p.id === userId);
    if (player) player.ready = ready;
  }

  canStart(room: Room): boolean {
    if (room.mode !== "online") return room.players.length >= 2;
    return room.players.length >= 2 && room.players.every((p) => p.ready || p.isHost);
  }

  startGame(room: Room) {
    room.status = "active";
    if (room.gameType === "ludo") {
      room.gameState = createLudoState(
        room.players.map((p) => ({ id: p.id, username: p.username, color: p.color as LudoColor }))
      );
    } else if (room.gameType === "tic_tac_toe") {
      room.gameState = createTTTState(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else if (room.gameType === "connect_four") {
      room.gameState = createC4State(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else if (room.gameType === "checkers") {
      room.gameState = createCheckersState(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else if (room.gameType === "chess") {
      room.gameState = createChessState(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else if (room.gameType === "memory_match") {
      room.gameState = createMemoryMatchState(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else if (room.gameType === "carrom") {
      room.gameState = createCarromState(room.players.map((p) => ({ id: p.id, username: p.username })));
    } else {
      room.gameState = createSLState(
        room.players.map((p) => ({ id: p.id, username: p.username, color: p.color as string }))
      );
    }
  }

  /** Resets a finished room back to an active game with the same seats/colors (a rematch). */
  rematch(room: Room): boolean {
    if (room.status !== "finished") return false;
    this.startGame(room);
    return true;
  }

  removePlayer(code: string, userId: string) {
    const room = this.getRoom(code);
    if (!room) return;
    if (room.status === "lobby") {
      room.players = room.players.filter((p) => p.id !== userId);
      if (room.players.length > 0 && !room.players.some((p) => p.isHost)) {
        room.players[0].isHost = true;
        room.hostId = room.players[0].id;
      }
      if (room.players.length === 0) this.rooms.delete(code);
    } else {
      const player = room.players.find((p) => p.id === userId);
      if (player) player.connected = false;
    }
  }

  addChat(code: string, username: string, message: string) {
    const room = this.getRoom(code);
    if (!room) return;
    const trimmed = message.slice(0, 300);
    room.chat.push({ username, message: trimmed, at: Date.now() });
    if (room.chat.length > 100) room.chat.shift();
  }
}

export const RoomManager = new RoomManagerImpl();

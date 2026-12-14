import type { Server, Socket } from "socket.io";
import { verifyToken } from "../auth.js";
import { RoomManager, type Room } from "../rooms/RoomManager.js";
import { prisma } from "../prisma.js";
import * as SL from "../game/snakesLadders.js";
import * as Ludo from "../game/ludo.js";
import * as TTT from "../game/ticTacToe.js";
import * as C4 from "../game/connectFour.js";
import * as Checkers from "../game/checkers.js";
import * as Chess from "../game/chess.js";
import * as Memory from "../game/memoryMatch.js";
import * as Carrom from "../game/carrom.js";
import { chooseLudoMove } from "../game/bots.js";

interface AuthedSocket extends Socket {
  data: {
    userId: string;
    username: string;
  };
}

function roomSnapshot(code: string) {
  const room = RoomManager.getRoom(code);
  if (!room) return null;
  return {
    code: room.code,
    gameType: room.gameType,
    mode: room.mode,
    isPrivate: room.isPrivate,
    maxPlayers: room.maxPlayers,
    status: room.status,
    players: room.players.map((p) => ({
      id: p.id,
      username: p.username,
      avatar: p.avatar,
      color: p.color,
      isHost: p.isHost,
      isBot: p.isBot,
      isLocal: p.isLocal,
      difficulty: p.difficulty,
      ready: p.ready,
      connected: p.connected,
    })),
    gameState: room.gameState,
    chat: room.chat,
  };
}

/** True if the given authenticated socket is allowed to act for `player`. */
function canActFor(room: Room, player: { id: string; isBot: boolean; isLocal: boolean }, userId: string): boolean {
  if (player.isBot) return false; // bots only move via automation, never a client event
  if (player.isLocal) return userId === room.hostId; // one device/socket plays every local seat
  return player.id === userId;
}

const BOT_THINK_MS = { easy: 500, medium: 800, hard: 1100 } as const;

async function finalizeMatch(code: string) {
  const room = RoomManager.getRoom(code);
  if (!room || !room.gameState) return;

  let winnerId: string | null = null;
  if (room.gameType === "ludo") {
    const state = room.gameState as Ludo.LudoState;
    winnerId = state.winnerIds[0] ?? null;
  } else if (room.gameType === "tic_tac_toe") {
    const state = room.gameState as TTT.TTTState;
    winnerId = state.winnerId;
  } else if (room.gameType === "connect_four") {
    const state = room.gameState as C4.C4State;
    winnerId = state.winnerId;
  } else if (room.gameType === "checkers") {
    const state = room.gameState as Checkers.CheckersState;
    winnerId = state.winnerId;
  } else if (room.gameType === "chess") {
    const state = room.gameState as Chess.ChessState;
    winnerId = state.winnerId;
  } else if (room.gameType === "memory_match") {
    const state = room.gameState as Memory.MemoryMatchState;
    winnerId = state.winnerId;
  } else if (room.gameType === "carrom") {
    const state = room.gameState as Carrom.CarromState;
    winnerId = state.winnerId;
  } else {
    const state = room.gameState as SL.SLState;
    winnerId = state.winnerId;
  }

  const humanPlayers = room.players.filter((p) => !p.isBot);
  try {
    await prisma.match.create({
      data: {
        gameType: room.gameType,
        roomCode: room.code,
        finishedAt: new Date(),
        winnerId,
        players: {
          create: humanPlayers.map((p) => ({
            userId: p.id,
            color: String(p.color),
            placement: p.id === winnerId ? 1 : null,
          })),
        },
      },
    });
    for (const p of humanPlayers) {
      await prisma.user.update({
        where: { id: p.id },
        data: {
          totalMatches: { increment: 1 },
          totalWins: p.id === winnerId ? { increment: 1 } : undefined,
        },
      });
    }
  } catch (err) {
    // Guest users and local/bot seats may not have a persisted row yet in every setup;
    // real deployments must run `prisma migrate deploy` first.
    console.error("Failed to persist match", err);
  }
}

function scheduleBotTurn(io: Server, code: string) {
  const room = RoomManager.getRoom(code);
  if (!room || room.status !== "active" || !room.gameState) return;

  if (room.gameType === "snakes_ladders") {
    const state = room.gameState as SL.SLState;
    const player = state.players[state.turnIndex];
    const seat = room.players.find((p) => p.id === player.id);
    if (!seat?.isBot) return;

    setTimeout(() => {
      const r = RoomManager.getRoom(code);
      if (!r || r.status !== "active" || !r.gameState) return;
      const st = r.gameState as SL.SLState;
      if (st.status !== "active") return;
      const roll = SL.rollDice();
      const { slid } = SL.applyRoll(st, player.id, roll);
      io.to(code).emit("game:update", { gameState: st, roll, slid });
      if ((st.status as SL.SLState["status"]) === "finished") {
        io.to(code).emit("game:finished", { winnerId: st.winnerId });
        r.status = "finished";
        void finalizeMatch(code);
        return;
      }
      scheduleBotTurn(io, code);
    }, BOT_THINK_MS.medium);
    return;
  }

  const state = room.gameState as Ludo.LudoState;
  const player = state.players[state.turnIndex];
  const seat = room.players.find((p) => p.id === player.id);
  if (!seat?.isBot) return;
  const difficulty = seat.difficulty ?? "medium";

  setTimeout(() => {
    const r = RoomManager.getRoom(code);
    if (!r || r.status !== "active" || !r.gameState) return;
    const st = r.gameState as Ludo.LudoState;
    if (st.status !== "active") return;
    const roll = Ludo.rollDice();
    const { skip } = Ludo.registerRoll(st, player.id, roll);
    io.to(code).emit("game:update", { gameState: st, roll, skip });

    if (skip) {
      scheduleBotTurn(io, code);
      return;
    }

    setTimeout(() => {
      const r2 = RoomManager.getRoom(code);
      if (!r2 || r2.status !== "active" || !r2.gameState) return;
      const st2 = r2.gameState as Ludo.LudoState;
      const livePlayer = st2.players.find((p) => p.id === player.id);
      if (!livePlayer || st2.lastRoll === null) return;
      const chosen = chooseLudoMove(st2, livePlayer, st2.lastRoll, difficulty);
      const { captured } = Ludo.moveToken(st2, player.id, chosen.id, st2.lastRoll);
      io.to(code).emit("game:update", { gameState: st2, captured });
      if (st2.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: st2.winnerIds[0] });
        r2.status = "finished";
        void finalizeMatch(code);
        return;
      }
      scheduleBotTurn(io, code);
    }, BOT_THINK_MS[difficulty]);
  }, BOT_THINK_MS[difficulty]);
}

export function registerSocketHandlers(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("Unauthorized"));
    const payload = verifyToken(token);
    if (!payload) return next(new Error("Unauthorized"));
    (socket as AuthedSocket).data = { userId: payload.userId, username: payload.username };
    next();
  });

  io.on("connection", (socket: Socket) => {
    const s = socket as AuthedSocket;

    socket.on("room:join", ({ code, avatar }: { code: string; avatar: string }) => {
      const result = RoomManager.joinRoom(code, { id: s.data.userId, username: s.data.username, avatar });
      if ("error" in result) {
        socket.emit("room:error", result.error);
        return;
      }
      RoomManager.setSocket(code, s.data.userId, socket.id);
      socket.join(code);
      io.to(code).emit("room:update", roomSnapshot(code));
      io.to(code).emit("room:notice", `${s.data.username} joined the room.`);
    });

    socket.on("room:ready", ({ code, ready }: { code: string; ready: boolean }) => {
      RoomManager.setReady(code, s.data.userId, ready);
      io.to(code).emit("room:update", roomSnapshot(code));
    });

    socket.on("room:start", ({ code }: { code: string }) => {
      const room = RoomManager.getRoom(code);
      if (!room) return;
      const host = room.players.find((p) => p.id === s.data.userId);
      if (!host?.isHost) {
        socket.emit("room:error", "Only the host can start the game");
        return;
      }
      if (!RoomManager.canStart(room)) {
        socket.emit("room:error", "All players must be ready");
        return;
      }
      RoomManager.startGame(room);
      io.to(code).emit("room:update", roomSnapshot(code));
      io.to(code).emit("game:started");
      scheduleBotTurn(io, code);
    });

    socket.on("room:rematch", ({ code }: { code: string }) => {
      const room = RoomManager.getRoom(code);
      if (!room) return;
      const host = room.players.find((p) => p.id === s.data.userId);
      if (!host?.isHost) {
        socket.emit("room:error", "Only the host can start a rematch");
        return;
      }
      if (!RoomManager.rematch(room)) {
        socket.emit("room:error", "Rematch is only available once the previous game has finished");
        return;
      }
      io.to(code).emit("room:update", roomSnapshot(code));
      io.to(code).emit("game:started");
      scheduleBotTurn(io, code);
    });

    socket.on("game:roll", ({ code }: { code: string }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState) return;

      if (room.gameType === "snakes_ladders") {
        const state = room.gameState as SL.SLState;
        const player = state.players[state.turnIndex];
        const seat = room.players.find((p) => p.id === player.id);
        if (!seat || !canActFor(room, seat, s.data.userId)) return;
        const roll = SL.rollDice();
        const { slid } = SL.applyRoll(state, player.id, roll);
        io.to(code).emit("game:update", { gameState: state, roll, slid });
        if (state.status === "finished") {
          io.to(code).emit("game:finished", { winnerId: state.winnerId });
          room.status = "finished";
          void finalizeMatch(code);
          return;
        }
        scheduleBotTurn(io, code);
      } else {
        const state = room.gameState as Ludo.LudoState;
        const player = state.players[state.turnIndex];
        const seat = room.players.find((p) => p.id === player.id);
        if (!seat || !canActFor(room, seat, s.data.userId)) return;
        const roll = Ludo.rollDice();
        const { skip } = Ludo.registerRoll(state, player.id, roll);
        io.to(code).emit("game:update", { gameState: state, roll, skip });
        if (skip) scheduleBotTurn(io, code);
      }
    });

    socket.on("game:move", ({ code, tokenId }: { code: string; tokenId: string }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState || room.gameType !== "ludo") return;
      const state = room.gameState as Ludo.LudoState;
      if (state.lastRoll === null) return;
      const player = state.players[state.turnIndex];
      const seat = room.players.find((p) => p.id === player.id);
      if (!seat || !canActFor(room, seat, s.data.userId)) return;
      const { captured } = Ludo.moveToken(state, player.id, tokenId, state.lastRoll);
      io.to(code).emit("game:update", { gameState: state, captured });
      if (state.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: state.winnerIds[0] });
        room.status = "finished";
        void finalizeMatch(code);
        return;
      }
      scheduleBotTurn(io, code);
    });

    socket.on("game:cell", ({ code, cell }: { code: string; cell: number }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState || room.gameType !== "tic_tac_toe") return;
      const state = room.gameState as TTT.TTTState;
      const player = state.players[state.turnIndex];
      const seat = room.players.find((p) => p.id === player.id);
      if (!seat || !canActFor(room, seat, s.data.userId)) return;
      const applied = TTT.applyMove(state, player.id, cell);
      if (!applied) return;
      io.to(code).emit("game:update", { gameState: state });
      if (state.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: state.winnerId });
        room.status = "finished";
        void finalizeMatch(code);
      }
    });

    socket.on("game:drop", ({ code, column }: { code: string; column: number }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState || room.gameType !== "connect_four") return;
      const state = room.gameState as C4.C4State;
      const player = state.players[state.turnIndex];
      const seat = room.players.find((p) => p.id === player.id);
      if (!seat || !canActFor(room, seat, s.data.userId)) return;
      const row = C4.dropDisc(state, player.id, column);
      if (row === null) return;
      io.to(code).emit("game:update", { gameState: state });
      if (state.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: state.winnerId });
        room.status = "finished";
        void finalizeMatch(code);
      }
    });

    socket.on("game:checkersMove", ({ code, from, to }: { code: string; from: number; to: number }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState || room.gameType !== "checkers") return;
      const state = room.gameState as Checkers.CheckersState;
      const player = state.players[state.turnIndex];
      const seat = room.players.find((p) => p.id === player.id);
      if (!seat || !canActFor(room, seat, s.data.userId)) return;
      const applied = Checkers.applyMove(state, player.id, from, to);
      if (!applied) return;
      io.to(code).emit("game:update", { gameState: state });
      if (state.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: state.winnerId });
        room.status = "finished";
        void finalizeMatch(code);
      }
    });

    socket.on(
      "game:chessMove",
      ({ code, from, to, promotion }: { code: string; from: number; to: number; promotion?: "q" | "r" | "b" | "n" }) => {
        const room = RoomManager.getRoom(code);
        if (!room || room.status !== "active" || !room.gameState || room.gameType !== "chess") return;
        const state = room.gameState as Chess.ChessState;
        const player = state.players[state.turnIndex];
        const seat = room.players.find((p) => p.id === player.id);
        if (!seat || !canActFor(room, seat, s.data.userId)) return;
        const applied = Chess.applyMove(state, player.id, from, to, promotion);
        if (!applied) return;
        io.to(code).emit("game:update", { gameState: state });
        if (state.status === "finished") {
          io.to(code).emit("game:finished", { winnerId: state.winnerId });
          room.status = "finished";
          void finalizeMatch(code);
        }
      }
    );

    socket.on("game:flip", ({ code, index }: { code: string; index: number }) => {
      const room = RoomManager.getRoom(code);
      if (!room || room.status !== "active" || !room.gameState || room.gameType !== "memory_match") return;
      const state = room.gameState as Memory.MemoryMatchState;
      const player = state.players[state.turnIndex];
      const seat = room.players.find((p) => p.id === player.id);
      if (!seat || !canActFor(room, seat, s.data.userId)) return;
      const applied = Memory.flipCard(state, player.id, index);
      if (!applied) return;
      io.to(code).emit("game:update", { gameState: state });
      if (state.status === "finished") {
        io.to(code).emit("game:finished", { winnerId: state.winnerId });
        room.status = "finished";
        void finalizeMatch(code);
      }
    });

    socket.on(
      "game:shot",
      ({
        code,
        startFraction,
        angle,
        power,
      }: {
        code: string;
        startFraction: number;
        angle: number;
        power: number;
      }) => {
        const room = RoomManager.getRoom(code);
        if (!room || room.status !== "active" || !room.gameState || room.gameType !== "carrom") return;
        const state = room.gameState as Carrom.CarromState;
        const player = state.players[state.turnIndex];
        const seat = room.players.find((p) => p.id === player.id);
        if (!seat || !canActFor(room, seat, s.data.userId)) return;
        const result = Carrom.takeShot(state, player.id, { startFraction, angle, power });
        if (!result) return;
        io.to(code).emit("game:update", { gameState: state, trajectory: result.trajectory });
        if (state.status === "finished") {
          io.to(code).emit("game:finished", { winnerId: state.winnerId });
          room.status = "finished";
          void finalizeMatch(code);
        }
      }
    );

    socket.on("chat:send", ({ code, message }: { code: string; message: string }) => {
      if (!message?.trim()) return;
      RoomManager.addChat(code, s.data.username, message);
      io.to(code).emit("chat:message", { username: s.data.username, message: message.slice(0, 300), at: Date.now() });
    });

    // "disconnecting" fires while socket.rooms still lists the rooms the socket
    // was in; by the time "disconnect" fires, Socket.IO has already removed it
    // from every room, so that event is too late to look them up here.
    socket.on("disconnecting", () => {
      for (const room of socket.rooms) {
        if (room === socket.id) continue;
        RoomManager.removePlayer(room, s.data.userId);
        io.to(room).emit("room:update", roomSnapshot(room));
        io.to(room).emit("room:notice", `${s.data.username} disconnected.`);
      }
    });
  });
}

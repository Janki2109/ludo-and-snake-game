import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { getSocket } from "../lib/socket";
import { playSound, setMuted } from "../lib/sound";
import LudoBoard from "../components/LudoBoard";
import SnakesLaddersBoard from "../components/SnakesLaddersBoard";
import Dice from "../components/Dice";
import TicTacToeBoard from "../components/TicTacToeBoard";
import ConnectFourBoard from "../components/ConnectFourBoard";
import CheckersBoard from "../components/CheckersBoard";
import ChessBoard from "../components/ChessBoard";
import MemoryMatchBoard from "../components/MemoryMatchBoard";
import CarromBoard from "../components/CarromBoard";
import Confetti from "../components/Confetti";
import LoadingScreen from "../components/LoadingScreen";
import { IMAGES } from "../assets/gameImages";
import { buildRoomInviteLink } from "../lib/publicUrl";
import type { LudoColor } from "../game/ludoBoard";

interface RoomPlayer {
  id: string;
  username: string;
  avatar: string;
  color: string;
  isHost: boolean;
  isBot: boolean;
  isLocal: boolean;
  difficulty?: "easy" | "medium" | "hard";
  ready: boolean;
  connected: boolean;
}

interface LudoToken {
  id: string;
  color: LudoColor;
  progress: number;
}
interface LudoPlayerState {
  id: string;
  username: string;
  color: LudoColor;
  tokens: LudoToken[];
}
interface LudoGameState {
  players: LudoPlayerState[];
  turnIndex: number;
  lastRoll: number | null;
  log: string[];
  winnerIds: string[];
  status: string;
  pendingMove: boolean;
}

interface SLPlayerState {
  id: string;
  username: string;
  color: string;
  position: number;
  finished: boolean;
}
interface SLGameState {
  players: SLPlayerState[];
  turnIndex: number;
  lastRoll: number | null;
  log: string[];
  winnerId: string | null;
  status: string;
}

interface TTTPlayerState {
  id: string;
  username: string;
  mark: "X" | "O";
}
interface TTTGameState {
  players: TTTPlayerState[];
  board: ("X" | "O" | null)[];
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface C4PlayerState {
  id: string;
  username: string;
  disc: "R" | "Y";
}
interface C4GameState {
  players: C4PlayerState[];
  board: ("R" | "Y" | null)[][];
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface CheckersPiece {
  color: "R" | "B";
  king: boolean;
}
interface CheckersPlayerState {
  id: string;
  username: string;
  color: "R" | "B";
}
interface CheckersGameState {
  players: CheckersPlayerState[];
  board: (CheckersPiece | null)[];
  turnIndex: number;
  mustContinueFrom: number | null;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface ChessPiece {
  color: "w" | "b";
  type: "p" | "n" | "b" | "r" | "q" | "k";
}
interface ChessPlayerState {
  id: string;
  username: string;
  color: "w" | "b";
}
interface ChessGameState {
  players: ChessPlayerState[];
  board: (ChessPiece | null)[];
  turnIndex: number;
  check: boolean;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface MemoryPlayerState {
  id: string;
  username: string;
  pairs: number;
}
interface MemoryGameState {
  players: MemoryPlayerState[];
  cards: string[];
  revealed: boolean[];
  matchedBy: (string | null)[];
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface SlideEvent {
  tokenId: string;
  from: number;
  to: number;
  kind: "snake" | "ladder";
  seq: number;
}

interface CarromPieceState {
  id: string;
  kind: "striker" | "white" | "black" | "queen";
  x: number;
  y: number;
  vx: number;
  vy: number;
  pocketed: boolean;
}
interface CarromPlayerState {
  id: string;
  username: string;
  color: "white" | "black";
  queenCovered: boolean;
}
interface CarromTrajectoryFrame {
  id: string;
  x: number;
  y: number;
  pocketed: boolean;
}
interface CarromGameState {
  players: CarromPlayerState[];
  pieces: CarromPieceState[];
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: string;
  log: string[];
}

interface RoomSnapshot {
  code: string;
  gameType:
    | "ludo"
    | "snakes_ladders"
    | "tic_tac_toe"
    | "connect_four"
    | "checkers"
    | "chess"
    | "memory_match"
    | "carrom";
  mode: "online" | "bot" | "local";
  maxPlayers: number;
  status: "lobby" | "active" | "finished";
  players: RoomPlayer[];
  gameState:
    | LudoGameState
    | SLGameState
    | TTTGameState
    | C4GameState
    | CheckersGameState
    | ChessGameState
    | MemoryGameState
    | CarromGameState
    | null;
  chat: { username: string; message: string; at: number }[];
}

export default function RoomPage() {
  const { code } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chat, setChat] = useState<{ username: string; message: string; at: number }[]>([]);
  const [celebrating, setCelebrating] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [slideEvent, setSlideEvent] = useState<SlideEvent | null>(null);
  const [carromTrajectory, setCarromTrajectory] = useState<CarromTrajectoryFrame[][] | null>(null);
  const slideSeqRef = useRef(0);
  const roomRef = useRef<RoomSnapshot | null>(null);
  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const { url: shareLink, error: shareLinkError } = buildRoomInviteLink(code ?? "");
  const gameLabel =
    room?.gameType === "ludo"
      ? "Ludo"
      : room?.gameType === "tic_tac_toe"
      ? "Tic Tac Toe"
      : room?.gameType === "connect_four"
      ? "Connect Four"
      : room?.gameType === "checkers"
      ? "Checkers"
      : room?.gameType === "chess"
      ? "Chess"
      : room?.gameType === "memory_match"
      ? "Memory Match"
      : room?.gameType === "carrom"
      ? "Carrom"
      : "Snakes & Ladders";
  const whatsappShareUrl = shareLink
    ? "https://wa.me/?text=" + encodeURIComponent("Join my " + gameLabel + " room: " + shareLink)
    : "";
  function shareInvite() {
    if (!shareLink) return;
    navigator.share({ title: "Join my game!", text: "Join my " + gameLabel + " room", url: shareLink }).catch(() => {});
  }

  const everJoinedRef = useRef(false);

  useEffect(() => {
    if (!token || !code) return;
    const socket = getSocket(token);

    socket.emit("room:join", { code, avatar: user?.avatar || "avatar-1" });

    socket.on("room:update", (snapshot: RoomSnapshot) => {
      everJoinedRef.current = true;
      setJoinError(null);
      setRoom(snapshot);
      setChat(snapshot.chat ?? []);
    });
    socket.on("room:notice", (msg: string) => {
      setNotice(msg);
      setTimeout(() => setNotice(null), 3000);
    });
    socket.on("room:error", (msg: string) => {
      // Before the room has ever loaded, this is a fatal join failure (bad code,
      // full room, already started) — show a dedicated screen instead of getting
      // stuck on an endless "Connecting..." spinner. Once in a room, an error is
      // transient (e.g. an out-of-turn action) and shouldn't block the UI.
      if (!everJoinedRef.current) {
        setJoinError(msg);
      } else {
        setNotice(msg);
        setTimeout(() => setNotice(null), 3000);
      }
    });
    socket.on("game:started", () => playSound("join"));
    socket.on(
      "game:update",
      (payload: {
        gameState?: RoomSnapshot["gameState"];
        roll?: number;
        slid?: { from: number; to: number; kind: "snake" | "ladder" };
        captured?: unknown[];
        trajectory?: CarromTrajectoryFrame[][];
      }) => {
        const { gameState, roll, slid, captured, trajectory } = payload;
        if (typeof roll === "number") playSound("dice");
        if (captured && captured.length > 0) playSound("capture");
        if (trajectory) {
          setCarromTrajectory(trajectory);
          playSound("move");
        }

        // The previous snapshot (before this update lands) tells us which
        // player's turn it just was, i.e. who triggered this roll — needed to
        // know which token to animate through the snake/ladder sequence.
        const prevRoom = roomRef.current;
        if (slid && gameState && prevRoom?.gameType === "snakes_ladders") {
          const prevState = prevRoom.gameState as SLGameState | null;
          const mover = prevState?.players[prevState.turnIndex];
          if (mover) {
            slideSeqRef.current += 1;
            setSlideEvent({
              tokenId: mover.id,
              from: slid.from,
              to: slid.to,
              kind: slid.kind,
              seq: slideSeqRef.current,
            });
          }
          playSound(slid.kind === "snake" ? "hiss" : "climb");
        } else if (slid) {
          playSound("slide");
        }

        if (gameState) {
          setRoom((prev) => (prev ? { ...prev, gameState } : prev));
        }
        setRolling(false);
      }
    );
    socket.on("game:finished", ({ winnerId }: { winnerId: string | null }) => {
      playSound("win");
      if (winnerId) {
        setNotice("We have a winner!");
        setCelebrating(true);
        setTimeout(() => setCelebrating(false), 4000);
      }
    });
    socket.on("chat:message", (msg: { username: string; message: string; at: number }) => {
      setChat((prev) => [...prev, msg]);
    });

    return () => {
      socket.off("room:update");
      socket.off("room:notice");
      socket.off("room:error");
      socket.off("game:started");
      socket.off("game:update");
      socket.off("game:finished");
      socket.off("chat:message");
    };
  }, [token, code]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.length]);

  const me = room?.players.find((p) => p.id === user?.id);
  const isHost = me?.isHost;

  function toggleReady() {
    if (!token || !code) return;
    playSound("click");
    getSocket(token).emit("room:ready", { code, ready: !me?.ready });
  }

  function startGame() {
    if (!token || !code) return;
    playSound("click");
    getSocket(token).emit("room:start", { code });
  }

  function rematch() {
    if (!token || !code) return;
    playSound("click");
    setCelebrating(false);
    getSocket(token).emit("room:rematch", { code });
  }

  function roll() {
    if (!token || !code) return;
    setRolling(true);
    getSocket(token).emit("game:roll", { code });
  }

  function moveToken(tokenId: string) {
    if (!token || !code) return;
    getSocket(token).emit("game:move", { code, tokenId });
    playSound("move");
  }

  function playCell(cell: number) {
    if (!token || !code) return;
    getSocket(token).emit("game:cell", { code, cell });
    playSound("move");
  }

  function dropColumn(column: number) {
    if (!token || !code) return;
    getSocket(token).emit("game:drop", { code, column });
    playSound("move");
  }

  function playCheckersMove(from: number, to: number) {
    if (!token || !code) return;
    getSocket(token).emit("game:checkersMove", { code, from, to });
    playSound("move");
  }

  function playChessMove(from: number, to: number, promotion?: "q" | "r" | "b" | "n") {
    if (!token || !code) return;
    getSocket(token).emit("game:chessMove", { code, from, to, promotion });
    playSound("move");
  }

  function flipMemoryCard(index: number) {
    if (!token || !code) return;
    getSocket(token).emit("game:flip", { code, index });
    playSound("move");
  }

  function takeCarromShot(startFraction: number, angle: number, power: number) {
    if (!token || !code) return;
    getSocket(token).emit("game:shot", { code, startFraction, angle, power });
  }

  function toggleSound() {
    setSoundOn((prev) => {
      setMuted(prev);
      return !prev;
    });
  }

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !code || !chatInput.trim()) return;
    getSocket(token).emit("chat:send", { code, message: chatInput });
    setChatInput("");
  }

  const ludoState = room?.gameType === "ludo" ? (room.gameState as LudoGameState | null) : null;
  const slState = room?.gameType === "snakes_ladders" ? (room.gameState as SLGameState | null) : null;
  const tttState = room?.gameType === "tic_tac_toe" ? (room.gameState as TTTGameState | null) : null;
  const c4State = room?.gameType === "connect_four" ? (room.gameState as C4GameState | null) : null;
  const checkersState = room?.gameType === "checkers" ? (room.gameState as CheckersGameState | null) : null;
  const chessState = room?.gameType === "chess" ? (room.gameState as ChessGameState | null) : null;
  const memoryState = room?.gameType === "memory_match" ? (room.gameState as MemoryGameState | null) : null;
  const carromState = room?.gameType === "carrom" ? (room.gameState as CarromGameState | null) : null;

  const currentTurnId =
    ludoState?.players[ludoState.turnIndex]?.id ??
    slState?.players[slState.turnIndex]?.id ??
    tttState?.players[tttState.turnIndex]?.id ??
    c4State?.players[c4State.turnIndex]?.id ??
    checkersState?.players[checkersState.turnIndex]?.id ??
    chessState?.players[chessState.turnIndex]?.id ??
    memoryState?.players[memoryState.turnIndex]?.id ??
    carromState?.players[carromState.turnIndex]?.id;
  const currentTurnSeat = room?.players.find((p) => p.id === currentTurnId);

  const isMyTurn = useMemo(() => {
    if (!currentTurnSeat) return false;
    if (currentTurnSeat.isBot) return false; // bots act automatically, never via this client
    if (room?.mode === "local") return me?.isHost ?? false; // one device plays every local seat
    return currentTurnSeat.id === user?.id;
  }, [currentTurnSeat, room, user]);

  const movableTokenIds = useMemo(() => {
    if (!ludoState || ludoState.lastRoll === null || !isMyTurn) return new Set<string>();
    const player = ludoState.players[ludoState.turnIndex];
    if (!player) return new Set<string>();
    const roll = ludoState.lastRoll;
    return new Set(
      player.tokens
        .filter((t) => {
          if (t.progress === 57) return false;
          if (t.progress === -1) return roll === 6;
          return t.progress + roll <= 57;
        })
        .map((t) => t.id)
    );
  }, [ludoState, user]);

  if (joinError) {
    return (
      <div className="min-h-screen bg-radial-glow flex items-center justify-center px-4">
        <div className="max-w-sm w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
          <h1 className="text-lg font-bold mb-2">Can't join this room</h1>
          <p className="text-white/60 text-sm mb-6">{joinError}</p>
          <button onClick={() => navigate("/lobby")} className="w-full py-2 rounded bg-gold text-black font-semibold">
            Back to home
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return <LoadingScreen message={`Connecting to room ${code}...`} />;
  }

  if (room.status === "lobby") {
    const seatsFilled = room.players.length;
    const emptySeats = Math.max(0, room.maxPlayers - seatsFilled);
    const canStartNow = seatsFilled >= 2 && room.players.every((p) => p.ready || p.isHost);

    return (
      <div className="min-h-screen bg-radial-glow flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-6">
          {isHost && seatsFilled === 1 && (
            <p className="text-green-400 text-xs font-semibold uppercase tracking-wide mb-2">Room created successfully</p>
          )}
          <p className="text-white/60 text-sm mb-1">
            {room.gameType === "ludo" ? "Ludo" : "Snakes & Ladders"} &middot; Up to {room.maxPlayers} players
          </p>
          <div className="mb-1">
            <span className="text-3xl font-black tracking-widest text-gold">{room.code}</span>
          </div>
          <p className="text-white/60 text-sm mb-4">
            <span className="text-gold font-semibold">
              {seatsFilled}/{room.maxPlayers} players joined
            </span>
          </p>

          {room.mode === "online" && (
            <div className="mb-6">
              <button
                onClick={() => navigator.clipboard.writeText(room.code)}
                className="w-full mb-2 px-3 py-2 rounded bg-gold text-black text-sm font-semibold"
              >
                Copy Room Code
              </button>
              {shareLink ? (
                <div className="flex gap-2">
                  <input readOnly value={shareLink} className="flex-1 px-3 py-2 bg-black/30 rounded border border-white/10 text-sm" />
                  <button
                    onClick={() => navigator.clipboard.writeText(shareLink)}
                    className="px-3 py-2 rounded border border-white/20 text-sm hover:border-gold transition"
                  >
                    Copy Link
                  </button>
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded bg-[#25D366] text-black text-sm font-semibold hover:brightness-110 transition"
                  >
                    WhatsApp
                  </a>
                  {typeof navigator.share === "function" && (
                    <button onClick={shareInvite} className="px-3 py-2 rounded border border-white/20 text-sm hover:border-gold transition">
                      Share
                    </button>
                  )}
                </div>
              ) : (
                <p className="px-3 py-2 bg-red-500/10 border border-red-500/30 rounded text-sm text-red-300">
                  {shareLinkError ?? "Invitation link unavailable."}
                </p>
              )}
            </div>
          )}

          <ul className="space-y-2 mb-6">
            <AnimatePresence initial={false}>
              {room.players.map((p) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, x: -16, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center gap-3 justify-between bg-black/20 px-3 py-2 rounded"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-black shrink-0"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.username.slice(0, 1).toUpperCase()}
                    </span>
                    {p.username} {p.isHost && <span className="text-gold text-xs">(host)</span>}
                  </span>
                  <span className={`text-xs ${p.ready || p.isHost ? "text-green-400" : "text-white/40"}`}>
                    {p.ready || p.isHost ? "Ready" : "Waiting"}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
            {Array.from({ length: emptySeats }).map((_, i) => (
              <li key={`empty-${i}`} className="flex items-center justify-between bg-black/10 px-3 py-2 rounded border border-dashed border-white/10 text-white/30">
                <span>Open seat</span>
                <span className="text-xs">Waiting for player…</span>
              </li>
            ))}
          </ul>

          {!isHost && (
            <button onClick={toggleReady} className="w-full py-2 rounded bg-white/10 hover:bg-white/20 transition mb-2">
              {me?.ready ? "Cancel ready" : "I'm ready"}
            </button>
          )}
          {isHost && (
            <button
              onClick={startGame}
              disabled={!canStartNow}
              className="w-full py-2 rounded bg-gold text-black font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {canStartNow ? "Start Game" : seatsFilled < 2 ? "Waiting for more players…" : "Waiting for players to be ready…"}
            </button>
          )}
          <button onClick={() => navigate("/lobby")} className="w-full mt-2 py-2 text-sm text-white/50">
            Leave room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-radial-glow px-4 py-6">
      <Confetti active={celebrating} />
      <div className="max-w-6xl mx-auto grid md:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-lg font-bold">Room {room.code}</h1>
            <div className="flex items-center gap-3">
              {notice && <span className="text-sm text-gold">{notice}</span>}
              {room.status === "finished" && isHost && (
                <button onClick={rematch} className="px-3 py-1.5 rounded-full bg-gold text-black text-sm font-semibold hover:brightness-110 transition">
                  Play Again
                </button>
              )}
              {room.status === "finished" && !isHost && <span className="text-sm text-white/50">Waiting for host to start a rematch…</span>}
              <button onClick={toggleSound} className="text-sm text-white/50 hover:text-gold" title="Toggle sound">
                {soundOn ? "🔊" : "🔇"}
              </button>
            </div>
          </div>

          {ludoState && (
            <div
              className="relative rounded-2xl p-4 md:p-6 flex items-center justify-center overflow-hidden"
              style={{
                backgroundImage: `linear-gradient(rgba(11,15,26,0.88), rgba(11,15,26,0.88)), url(${IMAGES.ludoBoardBg})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              <img
                src={IMAGES.birds2}
                alt=""
                aria-hidden
                loading="lazy"
                className="hidden md:block pointer-events-none absolute top-3 left-4 w-16 opacity-50 motion-safe:animate-drift-right"
              />
              <img
                src={IMAGES.dino2}
                alt=""
                aria-hidden
                loading="lazy"
                className="hidden md:block pointer-events-none absolute -bottom-2 -right-4 w-28 opacity-70 motion-safe:animate-float-slow"
                style={{ mixBlendMode: "multiply" }}
              />
              <LudoBoard
                tokens={ludoState.players.flatMap((p) => p.tokens)}
                movableTokenIds={movableTokenIds}
                onTokenClick={moveToken}
                activeColor={isMyTurn ? (currentTurnSeat?.color as LudoColor) : null}
              />
            </div>
          )}
          {slState && (
            <div
              className="relative rounded-2xl p-4 md:p-8 overflow-hidden"
              style={{
                background:
                  "radial-gradient(circle at 20% 15%, rgba(120,200,120,0.25), transparent 55%), radial-gradient(circle at 85% 80%, rgba(16,63,56,0.6), transparent 60%), linear-gradient(160deg, #0d2a22 0%, #0a1f1a 60%, #07140f 100%)",
              }}
            >
              <img
                src={IMAGES.snake1}
                alt=""
                aria-hidden
                loading="lazy"
                className="hidden md:block pointer-events-none absolute -top-5 -left-5 w-24 h-24 object-cover rounded-full shadow-xl ring-2 ring-ludogreen/40 opacity-80 motion-safe:animate-sway origin-bottom"
              />
              <img
                src={IMAGES.snake2}
                alt=""
                aria-hidden
                loading="lazy"
                className="hidden md:block pointer-events-none absolute -bottom-6 -right-6 w-28 h-28 object-cover rounded-full shadow-xl ring-2 ring-ludored/40 opacity-85 motion-safe:animate-float-slow"
              />
              <SnakesLaddersBoard
                tokens={slState.players.map((p) => ({ id: p.id, color: p.color, position: p.position }))}
                event={slideEvent}
              />
            </div>
          )}

          {slState && (
            <div className="flex items-center justify-center gap-6 mt-6">
              <Dice value={slState.lastRoll} rolling={rolling} disabled={!isMyTurn || rolling} onRoll={roll} />
            </div>
          )}

          {tttState && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <TicTacToeBoard board={tttState.board} onCellClick={playCell} canPlay={isMyTurn} />
            </div>
          )}

          {c4State && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <ConnectFourBoard board={c4State.board} onColumnClick={dropColumn} canPlay={isMyTurn} />
            </div>
          )}

          {checkersState && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <CheckersBoard
                board={checkersState.board}
                onMove={playCheckersMove}
                canPlay={isMyTurn}
                myColor={(me?.color as "R" | "B") ?? null}
              />
            </div>
          )}

          {chessState && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <ChessBoard
                board={chessState.board}
                onMove={playChessMove}
                canPlay={isMyTurn}
                myColor={(me?.color as "w" | "b") ?? null}
              />
            </div>
          )}

          {memoryState && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <MemoryMatchBoard
                cards={memoryState.cards}
                revealed={memoryState.revealed}
                matchedBy={memoryState.matchedBy}
                colorFor={(playerId) => room?.players.find((p) => p.id === playerId)?.color ?? "#999"}
                onFlip={flipMemoryCard}
                canPlay={isMyTurn}
              />
            </div>
          )}

          {carromState && (
            <div className="relative rounded-2xl p-6 md:p-10 bg-[#111827] flex items-center justify-center">
              <CarromBoard
                pieces={carromState.pieces}
                myBaselineY={carromState.players.findIndex((p) => p.id === me?.id) === 1 ? 60 : 940}
                myColor={
                  (carromState.players.find((p) => p.id === me?.id)?.color as "white" | "black" | undefined) ??
                  "white"
                }
                canPlay={isMyTurn}
                trajectory={carromTrajectory}
                onShoot={takeCarromShot}
              />
            </div>
          )}

          <div className="mt-4 text-sm text-white/60 max-h-28 overflow-y-auto bg-black/20 rounded p-3">
            {(ludoState?.log ?? slState?.log ?? tttState?.log ?? c4State?.log ?? checkersState?.log ?? chessState?.log ?? memoryState?.log ?? carromState?.log ?? []).slice(-6).map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          {ludoState && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
              <p className="text-xs uppercase tracking-wide text-white/50 mb-1">
                {currentTurnSeat?.isBot ? "Bot is playing" : isMyTurn ? "Your turn" : `${currentTurnSeat?.username ?? "…"}'s turn`}
              </p>
              <p className="font-semibold mb-3 flex items-center justify-center gap-2">
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: currentTurnSeat?.color }} />
                {currentTurnSeat?.username ?? "—"}
              </p>
              <div className="flex justify-center mb-3">
                <Dice value={ludoState.lastRoll} rolling={rolling} disabled={!isMyTurn || rolling} onRoll={roll} />
              </div>
              <p className="text-xs text-white/50">
                {isMyTurn
                  ? ludoState.lastRoll === null
                    ? "Roll the dice"
                    : movableTokenIds.size > 0
                      ? "Pick a token to move"
                      : "No valid move — turn will pass"
                  : "Waiting for the current player…"}
              </p>
            </div>
          )}

          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <h2 className="font-semibold mb-2 text-sm">Players</h2>
            {ludoState ? (
              <ul className="space-y-2 text-sm">
                {room.players.map((p) => {
                  const turnId = ludoState.players[ludoState.turnIndex]?.id;
                  const onTurn = p.id === turnId;
                  const lp = ludoState.players.find((x) => x.id === p.id);
                  const home = lp?.tokens.filter((t) => t.progress === -1).length ?? 0;
                  const finished = lp?.tokens.filter((t) => t.progress === 57).length ?? 0;
                  const onBoard = 4 - home - finished;
                  return (
                    <li
                      key={p.id}
                      className={`rounded-lg px-3 py-2 border ${onTurn ? "border-gold bg-gold/10" : "border-white/5 bg-black/10"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 font-medium">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                          {p.username}
                          {p.isBot && <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/60 uppercase">Bot</span>}
                        </span>
                        <span className={`w-2 h-2 rounded-full ${p.connected ? "bg-green-400" : "bg-white/20"}`} title={p.connected ? "online" : "offline"} />
                      </div>
                      <div className="flex gap-3 mt-1 text-[11px] text-white/50">
                        <span>Home: {home}</span>
                        <span>Board: {onBoard}</span>
                        <span>Finished: {finished}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="space-y-1 text-sm">
                {room.players.map((p) => {
                  const onTurn = p.id === currentTurnId;
                  return (
                    <li key={p.id} className={`flex justify-between ${onTurn ? "text-gold font-semibold" : "text-white/70"}`}>
                      <span className="flex items-center gap-1.5">
                        {p.username}
                        {p.isBot && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/60 uppercase">
                            Bot{onTurn ? " · thinking…" : ""}
                          </span>
                        )}
                      </span>
                      <span style={{ color: p.color }}>{p.color}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex-1 flex flex-col min-h-[260px]">
            <h2 className="font-semibold mb-2 text-sm">Chat</h2>
            <div className="flex-1 overflow-y-auto space-y-1 text-sm mb-2">
              {chat.map((m, i) => (
                <div key={i}>
                  <span className="text-gold">{m.username}: </span>
                  <span className="text-white/80">{m.message}</span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={sendChat} className="flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Say something..."
                className="flex-1 px-3 py-1.5 bg-black/30 rounded border border-white/10 text-sm outline-none focus:border-gold"
              />
              <button type="submit" className="px-3 py-1.5 rounded bg-gold text-black text-sm font-semibold">
                Send
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}

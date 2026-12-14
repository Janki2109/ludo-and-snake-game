export type PieceColor = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export interface Piece {
  color: PieceColor;
  type: PieceType;
}

export type Board = (Piece | null)[]; // length 64, index = row * 8 + col, row 0 = rank 8, col 0 = file a

export interface ChessPlayer {
  id: string;
  username: string;
  color: PieceColor;
}

export interface ChessMove {
  from: number;
  to: number;
  piece: Piece;
  captured?: Piece;
  isEnPassant?: boolean;
  capturedSquare?: number;
  isCastle?: "K" | "Q";
  doublePush?: boolean;
  promotion?: "q" | "r" | "b" | "n";
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  players: ChessPlayer[];
  board: Board;
  turnIndex: number;
  castling: CastlingRights;
  enPassantTarget: number | null;
  halfmoveClock: number;
  check: boolean;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

const KNIGHT_OFFSETS: [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_OFFSETS: [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
];
const BISHOP_DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const SLIDING_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

function idx(row: number, col: number): number {
  return row * 8 + col;
}
function rc(sq: number): [number, number] {
  return [Math.floor(sq / 8), sq % 8];
}
function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}
function pawnDir(color: PieceColor): number {
  return color === "w" ? -1 : 1;
}
function startRow(color: PieceColor): number {
  return color === "w" ? 6 : 1;
}
function promoRow(color: PieceColor): number {
  return color === "w" ? 0 : 7;
}
function squareName(sq: number): string {
  const [row, col] = rc(sq);
  return `${String.fromCharCode(97 + col)}${8 - row}`;
}

const BACK_RANK: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];

export function createChessState(players: { id: string; username: string }[]): ChessState {
  const board: Board = new Array(64).fill(null);
  for (let col = 0; col < 8; col++) {
    board[idx(0, col)] = { color: "b", type: BACK_RANK[col] };
    board[idx(1, col)] = { color: "b", type: "p" };
    board[idx(6, col)] = { color: "w", type: "p" };
    board[idx(7, col)] = { color: "w", type: BACK_RANK[col] };
  }
  return {
    players: players.map((p, i) => ({ id: p.id, username: p.username, color: i === 0 ? "w" : "b" })),
    board,
    turnIndex: 0,
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassantTarget: null,
    halfmoveClock: 0,
    check: false,
    winnerId: null,
    draw: false,
    status: "active",
    log: ["Game started. White moves first."],
  };
}

function addPawnMove(moves: ChessMove[], from: number, to: number, piece: Piece, captured?: Piece, extra: Partial<ChessMove> = {}) {
  const [toRow] = rc(to);
  if (toRow === promoRow(piece.color)) {
    for (const promotion of ["q", "r", "b", "n"] as const) {
      moves.push({ from, to, piece, captured, promotion, ...extra });
    }
  } else {
    moves.push({ from, to, piece, captured, ...extra });
  }
}

function pseudoMovesForSquare(board: Board, sq: number, enPassantTarget: number | null): ChessMove[] {
  const piece = board[sq];
  if (!piece) return [];
  const [row, col] = rc(sq);
  const moves: ChessMove[] = [];

  if (piece.type === "p") {
    const dir = pawnDir(piece.color);
    const oneRow = row + dir;
    if (inBounds(oneRow, col) && !board[idx(oneRow, col)]) {
      addPawnMove(moves, sq, idx(oneRow, col), piece);
      const twoRow = row + 2 * dir;
      if (row === startRow(piece.color) && !board[idx(twoRow, col)]) {
        moves.push({ from: sq, to: idx(twoRow, col), piece, doublePush: true });
      }
    }
    for (const dc of [-1, 1]) {
      const cr = row + dir;
      const cc = col + dc;
      if (!inBounds(cr, cc)) continue;
      const target = board[idx(cr, cc)];
      if (target && target.color !== piece.color) {
        addPawnMove(moves, sq, idx(cr, cc), piece, target);
      } else if (!target && enPassantTarget === idx(cr, cc)) {
        moves.push({ from: sq, to: idx(cr, cc), piece, isEnPassant: true, capturedSquare: idx(row, cc), captured: board[idx(row, cc)] ?? undefined });
      }
    }
  } else if (piece.type === "n") {
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (!inBounds(r, c)) continue;
      const target = board[idx(r, c)];
      if (!target || target.color !== piece.color) moves.push({ from: sq, to: idx(r, c), piece, captured: target ?? undefined });
    }
  } else if (piece.type === "k") {
    for (const [dr, dc] of KING_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (!inBounds(r, c)) continue;
      const target = board[idx(r, c)];
      if (!target || target.color !== piece.color) moves.push({ from: sq, to: idx(r, c), piece, captured: target ?? undefined });
    }
  } else {
    const dirs = piece.type === "b" ? BISHOP_DIRS : piece.type === "r" ? ROOK_DIRS : SLIDING_DIRS;
    for (const [dr, dc] of dirs) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const target = board[idx(r, c)];
        if (!target) {
          moves.push({ from: sq, to: idx(r, c), piece });
        } else {
          if (target.color !== piece.color) moves.push({ from: sq, to: idx(r, c), piece, captured: target });
          break;
        }
        r += dr;
        c += dc;
      }
    }
  }
  return moves;
}

export function isAttacked(board: Board, sq: number, byColor: PieceColor): boolean {
  const [row, col] = rc(sq);
  const dir = pawnDir(byColor);
  for (const dc of [-1, 1]) {
    const r = row - dir;
    const c = col + dc;
    if (inBounds(r, c)) {
      const p = board[idx(r, c)];
      if (p && p.color === byColor && p.type === "p") return true;
    }
  }
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inBounds(r, c)) {
      const p = board[idx(r, c)];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }
  for (const [dr, dc] of KING_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inBounds(r, c)) {
      const p = board[idx(r, c)];
      if (p && p.color === byColor && p.type === "k") return true;
    }
  }
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[idx(r, c)];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[idx(r, c)];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return false;
}

function simulateMove(board: Board, move: ChessMove): Board {
  const b = board.slice();
  b[move.to] = move.promotion ? { color: move.piece.color, type: move.promotion } : move.piece;
  b[move.from] = null;
  if (move.isEnPassant && move.capturedSquare !== undefined) b[move.capturedSquare] = null;
  if (move.isCastle) {
    const [row] = rc(move.from);
    if (move.isCastle === "K") {
      b[idx(row, 5)] = b[idx(row, 7)];
      b[idx(row, 7)] = null;
    } else {
      b[idx(row, 3)] = b[idx(row, 0)];
      b[idx(row, 0)] = null;
    }
  }
  return b;
}

function findKing(board: Board, color: PieceColor): number {
  return board.findIndex((p) => p?.color === color && p.type === "k");
}

function leavesKingInCheck(board: Board, move: ChessMove, color: PieceColor): boolean {
  const b = simulateMove(board, move);
  const kingSq = findKing(b, color);
  if (kingSq === -1) return true;
  return isAttacked(b, kingSq, color === "w" ? "b" : "w");
}

function castlingMoves(state: ChessState, color: PieceColor): ChessMove[] {
  const moves: ChessMove[] = [];
  const row = color === "w" ? 7 : 0;
  const kingSq = idx(row, 4);
  const king = state.board[kingSq];
  if (!king || king.type !== "k" || king.color !== color) return moves;
  const opp: PieceColor = color === "w" ? "b" : "w";
  if (isAttacked(state.board, kingSq, opp)) return moves;

  const kingSide = color === "w" ? state.castling.wK : state.castling.bK;
  if (kingSide) {
    const f = idx(row, 5);
    const g = idx(row, 6);
    const h = state.board[idx(row, 7)];
    if (!state.board[f] && !state.board[g] && h?.type === "r" && h.color === color) {
      if (!isAttacked(state.board, f, opp) && !isAttacked(state.board, g, opp)) {
        moves.push({ from: kingSq, to: g, piece: king, isCastle: "K" });
      }
    }
  }
  const queenSide = color === "w" ? state.castling.wQ : state.castling.bQ;
  if (queenSide) {
    const d = idx(row, 3);
    const c = idx(row, 2);
    const bSq = idx(row, 1);
    const a = state.board[idx(row, 0)];
    if (!state.board[d] && !state.board[c] && !state.board[bSq] && a?.type === "r" && a.color === color) {
      if (!isAttacked(state.board, d, opp) && !isAttacked(state.board, c, opp)) {
        moves.push({ from: kingSq, to: c, piece: king, isCastle: "Q" });
      }
    }
  }
  return moves;
}

export function generateLegalMoves(state: ChessState, color: PieceColor): ChessMove[] {
  const pseudo: ChessMove[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const piece = state.board[sq];
    if (piece && piece.color === color) pseudo.push(...pseudoMovesForSquare(state.board, sq, state.enPassantTarget));
  }
  pseudo.push(...castlingMoves(state, color));
  return pseudo.filter((m) => !leavesKingInCheck(state.board, m, color));
}

/** Applies a move for `playerId`; returns false (no mutation) if the move is illegal. */
export function applyMove(
  state: ChessState,
  playerId: string,
  from: number,
  to: number,
  promotion?: "q" | "r" | "b" | "n"
): boolean {
  if (state.status === "finished") return false;
  const current = state.players[state.turnIndex];
  if (!current || current.id !== playerId) return false;

  const legal = generateLegalMoves(state, current.color);
  const match = legal.find((m) => m.from === from && m.to === to && (m.promotion ? m.promotion === (promotion ?? "q") : true));
  if (!match) return false;

  const captured = match.captured;
  state.board[match.to] = match.promotion ? { color: match.piece.color, type: match.promotion } : match.piece;
  state.board[match.from] = null;
  if (match.isEnPassant && match.capturedSquare !== undefined) state.board[match.capturedSquare] = null;
  if (match.isCastle) {
    const [row] = rc(match.from);
    if (match.isCastle === "K") {
      state.board[idx(row, 5)] = state.board[idx(row, 7)];
      state.board[idx(row, 7)] = null;
    } else {
      state.board[idx(row, 3)] = state.board[idx(row, 0)];
      state.board[idx(row, 0)] = null;
    }
  }

  if (match.piece.type === "k") {
    if (match.piece.color === "w") {
      state.castling.wK = false;
      state.castling.wQ = false;
    } else {
      state.castling.bK = false;
      state.castling.bQ = false;
    }
  }
  if (match.from === idx(7, 0) || match.to === idx(7, 0)) state.castling.wQ = false;
  if (match.from === idx(7, 7) || match.to === idx(7, 7)) state.castling.wK = false;
  if (match.from === idx(0, 0) || match.to === idx(0, 0)) state.castling.bQ = false;
  if (match.from === idx(0, 7) || match.to === idx(0, 7)) state.castling.bK = false;

  state.enPassantTarget = match.doublePush ? (match.from + match.to) / 2 : null;
  state.halfmoveClock = match.piece.type === "p" || captured || match.isEnPassant ? 0 : state.halfmoveClock + 1;

  const promoText = match.promotion ? `=${match.promotion.toUpperCase()}` : "";
  state.log.push(`${current.username}: ${squareName(match.from)}→${squareName(match.to)}${promoText}`);

  state.turnIndex = (state.turnIndex + 1) % 2;
  const next = state.players[state.turnIndex];
  const nextLegal = generateLegalMoves(state, next.color);
  const nextKingSq = findKing(state.board, next.color);
  const nextInCheck = isAttacked(state.board, nextKingSq, current.color);
  state.check = nextInCheck;

  if (nextLegal.length === 0) {
    state.status = "finished";
    if (nextInCheck) {
      state.winnerId = current.id;
      state.log.push(`Checkmate! ${current.username} wins.`);
    } else {
      state.draw = true;
      state.log.push("Stalemate. Draw.");
    }
  } else if (state.halfmoveClock >= 100) {
    state.status = "finished";
    state.draw = true;
    state.log.push("Draw by the 50-move rule.");
  }

  return true;
}

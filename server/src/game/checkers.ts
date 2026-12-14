export type CheckerColor = "R" | "B";

export interface CheckersPlayer {
  id: string;
  username: string;
  color: CheckerColor;
}

export interface Piece {
  color: CheckerColor;
  king: boolean;
}

export type Board = (Piece | null)[]; // length 64, index = row * 8 + col

export interface CheckersMove {
  from: number;
  to: number;
  captured?: number;
}

export interface CheckersState {
  players: CheckersPlayer[];
  board: Board;
  turnIndex: number;
  mustContinueFrom: number | null;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

const ALL_DIRS: [number, number][] = [
  [1, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
];

function idx(row: number, col: number): number {
  return row * 8 + col;
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function rowCol(square: number): [number, number] {
  return [Math.floor(square / 8), square % 8];
}

function forwardDirs(color: CheckerColor): [number, number][] {
  return color === "R"
    ? [
        [1, -1],
        [1, 1],
      ]
    : [
        [-1, -1],
        [-1, 1],
      ];
}

function dirsFor(piece: Piece): [number, number][] {
  return piece.king ? ALL_DIRS : forwardDirs(piece.color);
}

export function createCheckersState(players: { id: string; username: string }[]): CheckersState {
  const board: Board = new Array(64).fill(null);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) board[idx(row, col)] = { color: "R", king: false };
    }
  }
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) board[idx(row, col)] = { color: "B", king: false };
    }
  }
  return {
    players: players.map((p, i) => ({ id: p.id, username: p.username, color: i === 0 ? "R" : "B" })),
    board,
    turnIndex: 0,
    mustContinueFrom: null,
    winnerId: null,
    draw: false,
    status: "active",
    log: ["Game started. Red moves first."],
  };
}

function captureMovesForPiece(board: Board, square: number, piece: Piece): CheckersMove[] {
  const [row, col] = rowCol(square);
  const moves: CheckersMove[] = [];
  for (const [dr, dc] of dirsFor(piece)) {
    const midRow = row + dr;
    const midCol = col + dc;
    const landRow = row + 2 * dr;
    const landCol = col + 2 * dc;
    if (!inBounds(landRow, landCol)) continue;
    const midPiece = board[idx(midRow, midCol)];
    const landSquare = idx(landRow, landCol);
    if (midPiece && midPiece.color !== piece.color && board[landSquare] === null) {
      moves.push({ from: square, to: landSquare, captured: idx(midRow, midCol) });
    }
  }
  return moves;
}

function simpleMovesForPiece(board: Board, square: number, piece: Piece): CheckersMove[] {
  const [row, col] = rowCol(square);
  const moves: CheckersMove[] = [];
  for (const [dr, dc] of dirsFor(piece)) {
    const r = row + dr;
    const c = col + dc;
    if (inBounds(r, c) && board[idx(r, c)] === null) moves.push({ from: square, to: idx(r, c) });
  }
  return moves;
}

function allCapturesForColor(board: Board, color: CheckerColor): CheckersMove[] {
  const moves: CheckersMove[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (piece && piece.color === color) moves.push(...captureMovesForPiece(board, sq, piece));
  }
  return moves;
}

function allSimpleMovesForColor(board: Board, color: CheckerColor): CheckersMove[] {
  const moves: CheckersMove[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (piece && piece.color === color) moves.push(...simpleMovesForPiece(board, sq, piece));
  }
  return moves;
}

export function legalMovesFor(state: CheckersState, color: CheckerColor): CheckersMove[] {
  if (state.mustContinueFrom !== null) {
    const piece = state.board[state.mustContinueFrom];
    if (!piece) return [];
    return captureMovesForPiece(state.board, state.mustContinueFrom, piece);
  }
  const captures = allCapturesForColor(state.board, color);
  if (captures.length > 0) return captures;
  return allSimpleMovesForColor(state.board, color);
}

function squareName(square: number): string {
  const [row, col] = rowCol(square);
  return `${String.fromCharCode(97 + col)}${8 - row}`;
}

/** Applies a move for `playerId`; returns false (no mutation) if the move is illegal. */
export function applyMove(state: CheckersState, playerId: string, from: number, to: number): boolean {
  if (state.status === "finished") return false;
  const current = state.players[state.turnIndex];
  if (!current || current.id !== playerId) return false;

  const legal = legalMovesFor(state, current.color);
  const move = legal.find((m) => m.from === from && m.to === to);
  if (!move) return false;

  const piece = state.board[move.from]!;
  state.board[move.to] = piece;
  state.board[move.from] = null;
  if (move.captured !== undefined) state.board[move.captured] = null;

  const [toRow] = rowCol(move.to);
  let promoted = false;
  if (!piece.king && ((piece.color === "R" && toRow === 7) || (piece.color === "B" && toRow === 0))) {
    piece.king = true;
    promoted = true;
  }

  const wasCapture = move.captured !== undefined;
  const canContinue = wasCapture && captureMovesForPiece(state.board, move.to, piece).length > 0;

  const moveDesc = `${current.username} ${wasCapture ? "captures to" : "moves to"} ${squareName(move.to)}${
    promoted ? " and becomes a king" : ""
  }`;
  state.log.push(moveDesc);

  if (canContinue) {
    state.mustContinueFrom = move.to;
    return true; // same player continues the multi-jump
  }

  state.mustContinueFrom = null;
  state.turnIndex = (state.turnIndex + 1) % state.players.length;

  const next = state.players[state.turnIndex];
  const nextHasPieces = state.board.some((p) => p?.color === next.color);
  const nextHasMoves = nextHasPieces && legalMovesFor(state, next.color).length > 0;
  if (!nextHasPieces || !nextHasMoves) {
    state.status = "finished";
    state.winnerId = current.id;
    state.log.push(`${next.username} has no moves left. ${current.username} wins!`);
  }

  return true;
}

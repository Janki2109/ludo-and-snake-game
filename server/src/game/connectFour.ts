export type Disc = "R" | "Y";

export const COLS = 7;
export const ROWS = 6;

export interface C4Player {
  id: string;
  username: string;
  disc: Disc;
}

export interface C4State {
  players: C4Player[];
  // board[col][row], row 0 = bottom. null = empty.
  board: (Disc | null)[][];
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

export function createC4State(players: { id: string; username: string }[]): C4State {
  const discs: Disc[] = ["R", "Y"];
  return {
    players: players.map((p, i) => ({ id: p.id, username: p.username, disc: discs[i] })),
    board: Array.from({ length: COLS }, () => Array(ROWS).fill(null)),
    turnIndex: 0,
    winnerId: null,
    draw: false,
    status: "active",
    log: [],
  };
}

function at(board: (Disc | null)[][], c: number, r: number): Disc | null {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  return board[c][r];
}

function checkWinner(board: (Disc | null)[][], lastCol: number, lastRow: number, disc: Disc): boolean {
  const directions: [number, number][] = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  for (const [dc, dr] of directions) {
    let count = 1;
    for (let step = 1; step < 4; step++) {
      if (at(board, lastCol + dc * step, lastRow + dr * step) === disc) count++;
      else break;
    }
    for (let step = 1; step < 4; step++) {
      if (at(board, lastCol - dc * step, lastRow - dr * step) === disc) count++;
      else break;
    }
    if (count >= 4) return true;
  }
  return false;
}

/** Drops a disc in `column` for `playerId`. Returns the landed row, or null if the move was illegal/rejected. */
export function dropDisc(state: C4State, playerId: string, column: number): number | null {
  if (state.status !== "active") return null;
  const player = state.players[state.turnIndex];
  if (!player || player.id !== playerId) return null;
  if (column < 0 || column >= COLS) return null;

  const col = state.board[column];
  const row = col.findIndex((cell) => cell === null);
  if (row === -1) return null; // column full

  col[row] = player.disc;
  state.log.push(`${player.username} dropped in column ${column}.`);

  if (checkWinner(state.board, column, row, player.disc)) {
    state.winnerId = player.id;
    state.status = "finished";
    state.log.push(`${player.username} wins!`);
    return row;
  }

  if (state.board.every((c) => c.every((cell) => cell !== null))) {
    state.draw = true;
    state.status = "finished";
    state.log.push("It's a draw.");
    return row;
  }

  state.turnIndex = (state.turnIndex + 1) % state.players.length;
  return row;
}

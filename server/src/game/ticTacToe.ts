export type Mark = "X" | "O";

export interface TTTPlayer {
  id: string;
  username: string;
  mark: Mark;
}

export interface TTTState {
  players: TTTPlayer[];
  board: (Mark | null)[]; // 9 cells, row-major
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function createTTTState(players: { id: string; username: string }[]): TTTState {
  const marks: Mark[] = ["X", "O"];
  return {
    players: players.map((p, i) => ({ id: p.id, username: p.username, mark: marks[i] })),
    board: Array(9).fill(null),
    turnIndex: 0,
    winnerId: null,
    draw: false,
    status: "active",
    log: [],
  };
}

function checkWinner(board: (Mark | null)[]): Mark | null {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

export function applyMove(state: TTTState, playerId: string, cell: number): boolean {
  if (state.status !== "active") return false;
  const player = state.players[state.turnIndex];
  if (!player || player.id !== playerId) return false;
  if (cell < 0 || cell > 8 || state.board[cell] !== null) return false;

  state.board[cell] = player.mark;
  state.log.push(`${player.username} played ${player.mark} at cell ${cell}.`);

  const winningMark = checkWinner(state.board);
  if (winningMark) {
    state.winnerId = player.id;
    state.status = "finished";
    state.log.push(`${player.username} wins!`);
    return true;
  }

  if (state.board.every((c) => c !== null)) {
    state.draw = true;
    state.status = "finished";
    state.log.push("It's a draw.");
    return true;
  }

  state.turnIndex = (state.turnIndex + 1) % state.players.length;
  return true;
}

export type LudoColor = "red" | "green" | "yellow" | "blue";

export const ALL_COLORS: LudoColor[] = ["red", "green", "yellow", "blue"];

// Global shared path has 52 cells (0-51). Each color enters the shared path
// at its own offset, travels 51 shared cells, then climbs its own 6-cell
// home column (progress 51-56), finishing at progress 57.
export const START_OFFSET: Record<LudoColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

// Safe cells: start squares + star squares, indices on the 0-51 shared path.
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const TRACK_LENGTH = 51; // shared cells before entering home column
export const HOME_COLUMN_LENGTH = 6; // progress 51..56
export const FINISH_PROGRESS = 57;

export interface LudoToken {
  id: string; // `${color}-${index}`
  color: LudoColor;
  progress: number; // -1 = in base, 0..56 on path/home column, 57 = finished
}

export interface LudoPlayer {
  id: string;
  username: string;
  color: LudoColor;
  tokens: LudoToken[];
}

export interface LudoState {
  players: LudoPlayer[];
  turnIndex: number;
  lastRoll: number | null;
  consecutiveSixes: number;
  log: string[];
  winnerIds: string[];
  status: "waiting" | "active" | "finished";
  pendingMove: boolean; // true after roll, waiting for player to pick a token
}

export function createLudoState(players: { id: string; username: string; color: LudoColor }[]): LudoState {
  return {
    players: players.map((p) => ({
      ...p,
      tokens: [0, 1, 2, 3].map((i) => ({ id: `${p.color}-${i}`, color: p.color, progress: -1 })),
    })),
    turnIndex: 0,
    lastRoll: null,
    consecutiveSixes: 0,
    log: [],
    winnerIds: [],
    status: "active",
    pendingMove: false,
  };
}

import { randomInt } from "node:crypto";

export function rollDice(): number {
  return randomInt(1, 7); // cryptographically secure, upper bound exclusive
}

export function globalCellOf(color: LudoColor, progress: number): number | null {
  if (progress < 0 || progress >= TRACK_LENGTH) return null;
  return (START_OFFSET[color] + progress) % 52;
}

export function movableTokens(player: LudoPlayer, roll: number): LudoToken[] {
  return player.tokens.filter((t) => {
    if (t.progress === FINISH_PROGRESS) return false;
    if (t.progress === -1) return roll === 6;
    return t.progress + roll <= FINISH_PROGRESS;
  });
}

export interface LudoMoveResult {
  state: LudoState;
  captured?: LudoToken[];
}

export function moveToken(state: LudoState, playerId: string, tokenId: string, roll: number): LudoMoveResult {
  const player = state.players[state.turnIndex];
  if (!player || player.id !== playerId) return { state };
  const token = player.tokens.find((t) => t.id === tokenId);
  if (!token) return { state };

  const captured: LudoToken[] = [];

  if (token.progress === -1) {
    if (roll !== 6) return { state };
    token.progress = 0;
  } else {
    const dest = token.progress + roll;
    if (dest > FINISH_PROGRESS) return { state };
    token.progress = dest;
  }

  if (token.progress < TRACK_LENGTH) {
    const myCell = globalCellOf(token.color, token.progress);
    if (myCell !== null && !SAFE_CELLS.has(myCell)) {
      for (const other of state.players) {
        if (other.color === token.color) continue;
        for (const ot of other.tokens) {
          if (ot.progress === -1 || ot.progress >= TRACK_LENGTH) continue;
          const otherCell = globalCellOf(other.color, ot.progress);
          if (otherCell === myCell) {
            ot.progress = -1;
            captured.push(ot);
          }
        }
      }
    }
  }

  if (token.progress === FINISH_PROGRESS) {
    state.log.push(`${player.username}'s token reached home!`);
    if (player.tokens.every((t) => t.progress === FINISH_PROGRESS)) {
      state.winnerIds.push(player.id);
      state.log.push(`${player.username} finished all tokens and wins!`);
      if (state.players.filter((p) => !state.winnerIds.includes(p.id)).length <= 1) {
        state.status = "finished";
      }
    }
  }

  if (captured.length > 0) {
    state.log.push(`${player.username} captured ${captured.length} token(s)!`);
  }

  state.pendingMove = false;

  const earnsExtraTurn = roll === 6 || captured.length > 0 || token.progress === FINISH_PROGRESS;
  if (state.status !== "finished" && !earnsExtraTurn) {
    advanceTurn(state);
  }

  return { state, captured };
}

export function registerRoll(state: LudoState, playerId: string, roll: number): { skip: boolean } {
  const player = state.players[state.turnIndex];
  if (!player || player.id !== playerId) return { skip: true };

  state.lastRoll = roll;
  state.consecutiveSixes = roll === 6 ? state.consecutiveSixes + 1 : 0;

  if (state.consecutiveSixes === 3) {
    state.log.push(`${player.username} rolled three sixes in a row, turn forfeited.`);
    state.consecutiveSixes = 0;
    advanceTurn(state);
    return { skip: true };
  }

  const options = movableTokens(player, roll);
  if (options.length === 0) {
    state.log.push(`${player.username} rolled ${roll} but has no valid move.`);
    advanceTurn(state);
    return { skip: true };
  }

  state.pendingMove = true;
  return { skip: false };
}

function advanceTurn(state: LudoState) {
  const n = state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (state.turnIndex + i) % n;
    if (!state.winnerIds.includes(state.players[idx].id)) {
      state.turnIndex = idx;
      state.consecutiveSixes = 0;
      state.pendingMove = false;
      return;
    }
  }
}

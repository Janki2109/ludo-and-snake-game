export const SNAKES: Record<number, number> = {
  99: 54,
  95: 75,
  92: 88,
  87: 24,
  62: 19,
  64: 60,
  49: 11,
  16: 6,
};

export const LADDERS: Record<number, number> = {
  2: 38,
  7: 14,
  8: 31,
  15: 26,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  78: 98,
  87: 94,
};

export interface SLPlayer {
  id: string;
  username: string;
  color: string;
  position: number; // 0 = not started, 1-100 = board cell
  finished: boolean;
}

export interface SLState {
  players: SLPlayer[];
  turnIndex: number;
  lastRoll: number | null;
  log: string[];
  winnerId: string | null;
  status: "waiting" | "active" | "finished";
}

export function createSLState(players: { id: string; username: string; color: string }[]): SLState {
  return {
    players: players.map((p) => ({ ...p, position: 0, finished: false })),
    turnIndex: 0,
    lastRoll: null,
    log: [],
    winnerId: null,
    status: "active",
  };
}

import { randomInt } from "node:crypto";

export function rollDice(): number {
  return randomInt(1, 7); // cryptographically secure, upper bound exclusive
}

export interface SLMoveResult {
  state: SLState;
  slid?: { from: number; to: number; kind: "snake" | "ladder" };
}

export function applyRoll(state: SLState, playerId: string, roll: number): SLMoveResult {
  if (state.status !== "active") return { state };
  const player = state.players[state.turnIndex];
  if (!player || player.id !== playerId || player.finished) return { state };

  state.lastRoll = roll;
  let next = player.position + roll;
  let slid: SLMoveResult["slid"];

  if (next > 100) {
    state.log.push(`${player.username} rolled ${roll} but needs exact roll to finish.`);
  } else {
    if (next === 100) {
      player.finished = true;
      state.winnerId = player.id;
      state.status = "finished";
    }
    const landedOn = next;
    if (SNAKES[landedOn]) {
      const from = landedOn;
      next = SNAKES[landedOn];
      slid = { from, to: next, kind: "snake" };
      state.log.push(`${player.username} was bitten by a snake: ${from} -> ${next}`);
    } else if (LADDERS[landedOn]) {
      const from = landedOn;
      next = LADDERS[landedOn];
      slid = { from, to: next, kind: "ladder" };
      state.log.push(`${player.username} climbed a ladder: ${from} -> ${next}`);
    } else {
      state.log.push(`${player.username} rolled ${roll}, moved to ${next}.`);
    }
    player.position = next;
  }

  if (!state.winnerId && roll !== 6) {
    advanceTurn(state);
  } else if (!state.winnerId && roll === 6) {
    state.log.push(`${player.username} rolled a 6 and goes again!`);
  }

  return { state, slid };
}

function advanceTurn(state: SLState) {
  const n = state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (state.turnIndex + i) % n;
    if (!state.players[idx].finished) {
      state.turnIndex = idx;
      return;
    }
  }
}

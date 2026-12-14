import { randomInt } from "node:crypto";

export interface MemoryPlayer {
  id: string;
  username: string;
  pairs: number;
}

export interface MemoryMatchState {
  players: MemoryPlayer[];
  cards: string[]; // symbol per cell
  revealed: boolean[]; // currently face-up (including permanently matched)
  matchedBy: (string | null)[]; // playerId that matched this cell, or null
  pendingFlips: number[]; // 0, 1, or 2 indices flipped this turn, not yet resolved
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

const SYMBOLS = ["🐸", "🦊", "🐼", "🐵", "🦁", "🐯", "🐨", "🐷"]; // 8 pairs = 16 cards

function shuffledDeck(): string[] {
  const deck = [...SYMBOLS, ...SYMBOLS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function createMemoryMatchState(players: { id: string; username: string }[]): MemoryMatchState {
  const cards = shuffledDeck();
  return {
    players: players.map((p) => ({ id: p.id, username: p.username, pairs: 0 })),
    cards,
    revealed: new Array(cards.length).fill(false),
    matchedBy: new Array(cards.length).fill(null),
    pendingFlips: [],
    turnIndex: 0,
    winnerId: null,
    draw: false,
    status: "active",
    log: ["Game started. Cards shuffled and face-down."],
  };
}

/** Flips a card for `playerId`; returns false (no mutation) if the flip is illegal. */
export function flipCard(state: MemoryMatchState, playerId: string, index: number): boolean {
  if (state.status === "finished") return false;
  const current = state.players[state.turnIndex];
  if (!current || current.id !== playerId) return false;
  if (index < 0 || index >= state.cards.length) return false;
  if (state.matchedBy[index]) return false;

  // A resolved mismatch is still shown until the next flip clears it.
  if (state.pendingFlips.length === 2) {
    for (const i of state.pendingFlips) {
      if (!state.matchedBy[i]) state.revealed[i] = false;
    }
    state.pendingFlips = [];
  }

  if (state.pendingFlips.includes(index) || state.revealed[index]) return false;

  state.revealed[index] = true;
  state.pendingFlips.push(index);
  state.log.push(`${current.username} flipped a card.`);

  if (state.pendingFlips.length < 2) return true;

  const [a, b] = state.pendingFlips;
  if (state.cards[a] === state.cards[b]) {
    state.matchedBy[a] = playerId;
    state.matchedBy[b] = playerId;
    current.pairs += 1;
    state.pendingFlips = [];
    state.log.push(`${current.username} found a matching pair! Goes again.`);

    if (state.matchedBy.every((m) => m !== null)) {
      state.status = "finished";
      const maxPairs = Math.max(...state.players.map((p) => p.pairs));
      const winners = state.players.filter((p) => p.pairs === maxPairs);
      if (winners.length === 1) {
        state.winnerId = winners[0].id;
        state.log.push(`All pairs matched. ${winners[0].username} wins with ${maxPairs} pairs!`);
      } else {
        state.draw = true;
        state.log.push(`All pairs matched. It's a draw at ${maxPairs} pairs each.`);
      }
    }
  } else {
    state.log.push(`${current.username} didn't find a match. Turn passes.`);
    state.turnIndex = (state.turnIndex + 1) % state.players.length;
  }

  return true;
}

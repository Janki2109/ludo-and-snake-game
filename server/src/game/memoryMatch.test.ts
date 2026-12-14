import { describe, it, expect } from "vitest";
import { createMemoryMatchState, flipCard, type MemoryMatchState } from "./memoryMatch.js";

function players() {
  return [
    { id: "a", username: "Alice" },
    { id: "b", username: "Bob" },
  ];
}

describe("memoryMatch", () => {
  it("shuffles a 16-card deck of 8 pairs", () => {
    const state = createMemoryMatchState(players());
    expect(state.cards).toHaveLength(16);
    const counts = new Map<string, number>();
    for (const c of state.cards) counts.set(c, (counts.get(c) ?? 0) + 1);
    expect([...counts.values()]).toEqual(expect.arrayContaining([2, 2, 2, 2, 2, 2, 2, 2]));
    expect(state.players[state.turnIndex].id).toBe("a");
  });

  it("rejects a flip by the wrong player", () => {
    const state = createMemoryMatchState(players());
    const ok = flipCard(state, "b", 0);
    expect(ok).toBe(false);
  });

  it("keeps the same player's turn on a match and awards a pair", () => {
    const state = createMemoryMatchState(players());
    // Force a known layout so we can engineer a guaranteed match.
    state.cards = ["🐸", "🦊", "🐸", "🦊", ...state.cards.slice(4)];
    flipCard(state, "a", 0);
    const ok = flipCard(state, "a", 2);
    expect(ok).toBe(true);
    expect(state.players[0].pairs).toBe(1);
    expect(state.turnIndex).toBe(0); // still Alice's turn
    expect(state.matchedBy[0]).toBe("a");
    expect(state.matchedBy[2]).toBe("a");
  });

  it("passes the turn on a mismatch and hides the cards on the next flip", () => {
    const state = createMemoryMatchState(players());
    state.cards = ["🐸", "🦊", "🐼", "🦁", ...state.cards.slice(4)];
    flipCard(state, "a", 0);
    const ok = flipCard(state, "a", 1); // mismatch
    expect(ok).toBe(true);
    expect(state.turnIndex).toBe(1); // turn passed to Bob
    expect(state.revealed[0]).toBe(true); // still shown until next flip
    expect(state.revealed[1]).toBe(true);

    const bobFlip = flipCard(state, "b", 2);
    expect(bobFlip).toBe(true);
    expect(state.revealed[0]).toBe(false); // mismatch cleared
    expect(state.revealed[1]).toBe(false);
  });

  it("rejects flipping an already-matched or already-revealed card", () => {
    const state = createMemoryMatchState(players());
    state.cards = ["🐸", "🦊", "🐸", "🦁", ...state.cards.slice(4)];
    flipCard(state, "a", 0);
    flipCard(state, "a", 2); // match, pairs=1, still a's turn
    const reflip = flipCard(state, "a", 0);
    expect(reflip).toBe(false); // already matched

    flipCard(state, "a", 1);
    const sameCard = flipCard(state, "a", 1);
    expect(sameCard).toBe(false); // already revealed as the pending flip
  });

  it("declares a winner once every pair is matched", () => {
    const state = createMemoryMatchState(players());
    // Lay out 2 pairs only, both won by Alice, to finish the game deterministically.
    state.cards = ["🐸", "🐸", "🦊", "🦊"];
    state.revealed = [false, false, false, false];
    state.matchedBy = [null, null, null, null];
    flipCard(state, "a", 0);
    flipCard(state, "a", 1); // match 1
    flipCard(state, "a", 2);
    const ok = flipCard(state, "a", 3); // match 2, all matched
    expect(ok).toBe(true);
    expect(state.status).toBe("finished");
    expect(state.winnerId).toBe("a");
    expect(state.draw).toBe(false);
  });

  it("rejects further flips once the game is finished", () => {
    const state: MemoryMatchState = createMemoryMatchState(players());
    state.status = "finished";
    state.winnerId = "a";
    const ok = flipCard(state, "a", 0);
    expect(ok).toBe(false);
  });
});

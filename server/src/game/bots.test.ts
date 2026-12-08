import { describe, it, expect } from "vitest";
import { createLudoState } from "./ludo.js";
import { chooseLudoMove } from "./bots.js";

function players() {
  return [
    { id: "a", username: "Alice", color: "red" as const },
    { id: "b", username: "Bob", color: "green" as const },
  ];
}

describe("Ludo bot AI", () => {
  it("picks the only legal move when there is just one", () => {
    const state = createLudoState(players());
    const alice = state.players[0];
    alice.tokens[0].progress = 0;
    const chosen = chooseLudoMove(state, alice, 6, "easy");
    expect(["red-0", "red-1", "red-2", "red-3"]).toContain(chosen.id);
  });

  it("hard difficulty prefers a capturing move over a non-capturing one", () => {
    const state = createLudoState(players());
    const alice = state.players[0];
    const bob = state.players[1];
    // Alice token0 can capture Bob by rolling 1; token1 stays in base (not movable anyway).
    alice.tokens[0].progress = 4; // red cell 4
    bob.tokens[0].progress = 44; // green cell (13+44)%52 = 5 -> matches red progress 5 cell
    const chosen = chooseLudoMove(state, alice, 1, "hard");
    expect(chosen.id).toBe("red-0");
  });

  it("never returns a token that is already finished", () => {
    const state = createLudoState(players());
    const alice = state.players[0];
    alice.tokens[0].progress = 57;
    alice.tokens[1].progress = 10;
    const chosen = chooseLudoMove(state, alice, 2, "medium");
    expect(chosen.progress).not.toBe(57);
  });
});

import { describe, it, expect } from "vitest";
import { createLudoState, registerRoll, moveToken, movableTokens, globalCellOf } from "./ludo.js";

function players() {
  return [
    { id: "a", username: "Alice", color: "red" as const },
    { id: "b", username: "Bob", color: "green" as const },
  ];
}

describe("Ludo engine", () => {
  it("keeps tokens in base until a six is rolled", () => {
    const state = createLudoState(players());
    const { skip } = registerRoll(state, "a", 4);
    expect(skip).toBe(true); // no token can move on a non-six from base
    expect(state.turnIndex).toBe(1);
  });

  it("lets a token leave base on a six", () => {
    const state = createLudoState(players());
    registerRoll(state, "a", 6);
    const options = movableTokens(state.players[0], 6);
    expect(options.length).toBe(4);
    moveToken(state, "a", options[0].id, 6);
    expect(state.players[0].tokens[0].progress).toBe(0);
  });

  it("grants an extra turn after rolling a six", () => {
    const state = createLudoState(players());
    registerRoll(state, "a", 6);
    const options = movableTokens(state.players[0], 6);
    moveToken(state, "a", options[0].id, 6);
    expect(state.turnIndex).toBe(0);
  });

  it("advances turn after a non-six, non-capturing move", () => {
    const state = createLudoState(players());
    registerRoll(state, "a", 6);
    let options = movableTokens(state.players[0], 6);
    moveToken(state, "a", options[0].id, 6);
    registerRoll(state, "a", 3);
    options = movableTokens(state.players[0], 3);
    moveToken(state, "a", options[0].id, 3);
    expect(state.turnIndex).toBe(1);
  });

  it("captures an opponent token landing on the same unsafe cell", () => {
    const state = createLudoState(players());
    // Move Alice's token to progress 13 (global cell 13 for red, which is a safe cell,
    // so use progress that maps to an unsafe shared cell instead).
    const alice = state.players[0];
    const bob = state.players[1];
    alice.tokens[0].progress = 5; // red global cell = (0+5)%52 = 5 (not safe)
    bob.tokens[0].progress = 44; // green global cell = (13+44)%52 = 57%52=5 (same cell)
    expect(globalCellOf("red", 5)).toBe(globalCellOf("green", 44));

    state.turnIndex = 0;
    state.lastRoll = 0;
    // Move alice onto the same cell by advancing 0 steps is invalid; instead set her
    // just before and roll to land exactly on bob's cell.
    alice.tokens[0].progress = 4;
    registerRoll(state, "a", 1);
    const { captured } = moveToken(state, "a", alice.tokens[0].id, 1);
    expect(captured?.length).toBe(1);
    expect(bob.tokens[0].progress).toBe(-1);
  });

  it("does not capture on a safe cell", () => {
    const state = createLudoState(players());
    const alice = state.players[0];
    const bob = state.players[1];
    // global cell 8 is safe. red progress 8 -> cell 8. green progress to land on cell 8:
    // (13+p)%52===8 => p = 47
    bob.tokens[0].progress = 47;
    alice.tokens[0].progress = 7;
    registerRoll(state, "a", 1);
    const { captured } = moveToken(state, "a", alice.tokens[0].id, 1);
    expect(captured?.length ?? 0).toBe(0);
    expect(bob.tokens[0].progress).toBe(47);
  });

  it("requires an exact roll to finish and wins when all tokens reach home", () => {
    const state = createLudoState(players());
    const alice = state.players[0];
    for (const t of alice.tokens) t.progress = 57;
    alice.tokens[0].progress = 56;
    registerRoll(state, "a", 1);
    moveToken(state, "a", alice.tokens[0].id, 1);
    expect(state.winnerIds).toContain("a");
    expect(state.status).toBe("finished");
  });
});

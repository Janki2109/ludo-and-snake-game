import { describe, it, expect } from "vitest";
import { createC4State, dropDisc, COLS, ROWS } from "./connectFour.js";

function players() {
  return [
    { id: "a", username: "Alice" },
    { id: "b", username: "Bob" },
  ];
}

describe("Connect Four engine", () => {
  it("assigns R to the first player and Y to the second", () => {
    const state = createC4State(players());
    expect(state.players[0].disc).toBe("R");
    expect(state.players[1].disc).toBe("Y");
  });

  it("rejects a move out of turn", () => {
    const state = createC4State(players());
    const row = dropDisc(state, "b", 0);
    expect(row).toBeNull();
  });

  it("stacks discs in a column from the bottom up", () => {
    const state = createC4State(players());
    const r1 = dropDisc(state, "a", 3);
    expect(r1).toBe(0);
    dropDisc(state, "b", 3);
    const r3 = dropDisc(state, "a", 3);
    expect(r3).toBe(2);
  });

  it("rejects a drop into a full column", () => {
    const state = createC4State(players());
    for (let i = 0; i < ROWS; i++) {
      dropDisc(state, state.players[state.turnIndex].id, 0);
    }
    const turnPlayer = state.players[state.turnIndex].id;
    const row = dropDisc(state, turnPlayer, 0);
    expect(row).toBeNull();
  });

  it("advances turn after a valid move", () => {
    const state = createC4State(players());
    dropDisc(state, "a", 0);
    expect(state.turnIndex).toBe(1);
  });

  it("detects a horizontal win", () => {
    const state = createC4State(players());
    dropDisc(state, "a", 0); // R
    dropDisc(state, "b", 0); // Y
    dropDisc(state, "a", 1); // R
    dropDisc(state, "b", 1); // Y
    dropDisc(state, "a", 2); // R
    dropDisc(state, "b", 2); // Y
    dropDisc(state, "a", 3); // R wins row 0: cols 0-3
    expect(state.winnerId).toBe("a");
    expect(state.status).toBe("finished");
  });

  it("detects a vertical win", () => {
    const state = createC4State(players());
    dropDisc(state, "a", 0); // R
    dropDisc(state, "b", 1); // Y
    dropDisc(state, "a", 0); // R
    dropDisc(state, "b", 1); // Y
    dropDisc(state, "a", 0); // R
    dropDisc(state, "b", 1); // Y
    dropDisc(state, "a", 0); // R wins vertical col 0
    expect(state.winnerId).toBe("a");
  });

  it("detects a diagonal win", () => {
    const state = createC4State(players());
    // Builds a rising diagonal of R at (0,0),(1,1),(2,2),(3,3), with Y
    // filling the cells underneath so each R lands at the right height.
    dropDisc(state, "a", 0); // R (0,0)
    dropDisc(state, "b", 1); // Y (1,0)
    dropDisc(state, "a", 1); // R (1,1)
    dropDisc(state, "b", 2); // Y (2,0)
    dropDisc(state, "a", 3); // R (3,0)
    dropDisc(state, "b", 2); // Y (2,1)
    dropDisc(state, "a", 2); // R (2,2)
    dropDisc(state, "b", 3); // Y (3,1)
    dropDisc(state, "a", 4); // R (4,0)
    dropDisc(state, "b", 3); // Y (3,2)
    dropDisc(state, "a", 3); // R (3,3) completes the diagonal
    expect(state.winnerId).toBe("a");
    expect(state.status).toBe("finished");
  });

  it("rejects moves after the game has finished", () => {
    const state = createC4State(players());
    dropDisc(state, "a", 0);
    dropDisc(state, "b", 0);
    dropDisc(state, "a", 1);
    dropDisc(state, "b", 1);
    dropDisc(state, "a", 2);
    dropDisc(state, "b", 2);
    dropDisc(state, "a", 3); // R wins
    const row = dropDisc(state, "b", 4);
    expect(row).toBeNull();
  });

  it("rejects a bad column index", () => {
    const state = createC4State(players());
    expect(dropDisc(state, "a", -1)).toBeNull();
    expect(dropDisc(state, "a", COLS)).toBeNull();
  });
});

import { describe, it, expect } from "vitest";
import { createTTTState, applyMove } from "./ticTacToe.js";

function players() {
  return [
    { id: "a", username: "Alice" },
    { id: "b", username: "Bob" },
  ];
}

describe("Tic Tac Toe engine", () => {
  it("assigns X to the first player and O to the second", () => {
    const state = createTTTState(players());
    expect(state.players[0].mark).toBe("X");
    expect(state.players[1].mark).toBe("O");
  });

  it("rejects a move out of turn", () => {
    const state = createTTTState(players());
    const ok = applyMove(state, "b", 0);
    expect(ok).toBe(false);
    expect(state.board[0]).toBeNull();
  });

  it("rejects a move on an occupied cell", () => {
    const state = createTTTState(players());
    applyMove(state, "a", 0);
    const ok = applyMove(state, "b", 0);
    expect(ok).toBe(false);
  });

  it("advances turn after a valid move", () => {
    const state = createTTTState(players());
    applyMove(state, "a", 0);
    expect(state.turnIndex).toBe(1);
  });

  it("detects a horizontal win", () => {
    const state = createTTTState(players());
    applyMove(state, "a", 0); // X
    applyMove(state, "b", 3); // O
    applyMove(state, "a", 1); // X
    applyMove(state, "b", 4); // O
    applyMove(state, "a", 2); // X wins top row
    expect(state.winnerId).toBe("a");
    expect(state.status).toBe("finished");
  });

  it("detects a diagonal win", () => {
    const state = createTTTState(players());
    applyMove(state, "a", 0); // X
    applyMove(state, "b", 1); // O
    applyMove(state, "a", 4); // X
    applyMove(state, "b", 2); // O
    applyMove(state, "a", 8); // X wins diagonal
    expect(state.winnerId).toBe("a");
  });

  it("detects a draw", () => {
    const state = createTTTState(players());
    // X O X
    // X O O
    // O X X
    const moves: [string, number][] = [
      ["a", 0], ["b", 1], ["a", 2],
      ["b", 4], ["a", 3], ["b", 5],
      ["a", 7], ["b", 6], ["a", 8],
    ];
    for (const [id, cell] of moves) applyMove(state, id, cell);
    expect(state.draw).toBe(true);
    expect(state.winnerId).toBeNull();
    expect(state.status).toBe("finished");
  });

  it("rejects moves after the game has finished", () => {
    const state = createTTTState(players());
    applyMove(state, "a", 0);
    applyMove(state, "b", 3);
    applyMove(state, "a", 1);
    applyMove(state, "b", 4);
    applyMove(state, "a", 2); // X wins
    const ok = applyMove(state, "b", 5);
    expect(ok).toBe(false);
  });
});

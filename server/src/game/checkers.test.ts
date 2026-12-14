import { describe, it, expect } from "vitest";
import { createCheckersState, applyMove, legalMovesFor, type CheckersState } from "./checkers.js";

function players() {
  return [
    { id: "a", username: "Alice" },
    { id: "b", username: "Bob" },
  ];
}

describe("checkers", () => {
  it("sets up 12 pieces per side, red to move first", () => {
    const state = createCheckersState(players());
    const red = state.board.filter((p) => p?.color === "R");
    const black = state.board.filter((p) => p?.color === "B");
    expect(red).toHaveLength(12);
    expect(black).toHaveLength(12);
    expect(state.players[state.turnIndex].color).toBe("R");
  });

  it("rejects a move by the wrong player", () => {
    const state = createCheckersState(players());
    const ok = applyMove(state, "b", 16, 21); // b2->c3 is a valid-looking square but it's not b's turn
    expect(ok).toBe(false);
  });

  it("allows a simple forward diagonal move for the player to move", () => {
    const state = createCheckersState(players());
    // Red men sit on dark squares of rows 0-2. Square 17 (row2,col1) -> row3,col2 = square 26.
    const ok = applyMove(state, "a", 17, 26);
    expect(ok).toBe(true);
    expect(state.board[26]?.color).toBe("R");
    expect(state.board[17]).toBeNull();
    expect(state.players[state.turnIndex].color).toBe("B");
  });

  it("enforces mandatory capture when one is available", () => {
    const state = createCheckersState(players());
    // Clear the board and hand-place a forced-capture scenario.
    state.board.fill(null);
    state.board[idx(2, 2)] = { color: "R", king: false }; // red man
    state.board[idx(3, 3)] = { color: "B", king: false }; // black man adjacent diagonally forward
    // Another red man elsewhere with a normal (non-capture) move available.
    state.board[idx(0, 0)] = { color: "R", king: false };
    const legal = legalMovesFor(state, "R");
    // Every legal move must be the capture, since a capture exists.
    expect(legal.length).toBe(1);
    expect(legal[0]).toMatchObject({ from: idx(2, 2), to: idx(4, 4), captured: idx(3, 3) });

    // A non-capture move should be rejected while the capture is mandatory.
    const rejected = applyMove(state, "a", idx(0, 0), idx(1, 1));
    expect(rejected).toBe(false);

    const applied = applyMove(state, "a", idx(2, 2), idx(4, 4));
    expect(applied).toBe(true);
    expect(state.board[idx(3, 3)]).toBeNull(); // captured piece removed
    expect(state.board[idx(4, 4)]?.color).toBe("R");
  });

  it("forces the same piece to continue a multi-jump", () => {
    const state = createCheckersState(players());
    state.board.fill(null);
    state.board[idx(2, 2)] = { color: "R", king: false };
    state.board[idx(3, 3)] = { color: "B", king: false };
    state.board[idx(5, 5)] = { color: "B", king: false };

    const first = applyMove(state, "a", idx(2, 2), idx(4, 4));
    expect(first).toBe(true);
    expect(state.mustContinueFrom).toBe(idx(4, 4));
    expect(state.players[state.turnIndex].color).toBe("R"); // still red's turn

    // Red must continue jumping from (4,4); any other move is illegal.
    const legal = legalMovesFor(state, "R");
    expect(legal).toHaveLength(1);
    expect(legal[0]).toMatchObject({ from: idx(4, 4), to: idx(6, 6), captured: idx(5, 5) });

    const second = applyMove(state, "a", idx(4, 4), idx(6, 6));
    expect(second).toBe(true);
    expect(state.mustContinueFrom).toBeNull();
    expect(state.players[state.turnIndex].color).toBe("B"); // turn passes after the chain ends
  });

  it("promotes a man to a king on reaching the back row", () => {
    const state = createCheckersState(players());
    state.board.fill(null);
    state.board[idx(6, 2)] = { color: "R", king: false };
    const ok = applyMove(state, "a", idx(6, 2), idx(7, 1));
    expect(ok).toBe(true);
    expect(state.board[idx(7, 1)]?.king).toBe(true);
  });

  it("declares a winner when the opponent has no pieces left", () => {
    const state = createCheckersState(players());
    state.board.fill(null);
    state.board[idx(2, 2)] = { color: "R", king: false };
    state.board[idx(3, 3)] = { color: "B", king: false }; // black's only piece, about to be captured
    const ok = applyMove(state, "a", idx(2, 2), idx(4, 4));
    expect(ok).toBe(true);
    expect(state.status).toBe("finished");
    expect(state.winnerId).toBe("a");
  });

  it("rejects further moves once the game is finished", () => {
    const state = createCheckersState(players());
    state.board.fill(null);
    state.board[idx(2, 2)] = { color: "R", king: false };
    state.board[idx(3, 3)] = { color: "B", king: false };
    applyMove(state, "a", idx(2, 2), idx(4, 4));
    expect(state.status).toBe("finished");
    const after = applyMove(state, "a", idx(4, 4), idx(5, 5));
    expect(after).toBe(false);
  });
});

function idx(row: number, col: number): number {
  return row * 8 + col;
}

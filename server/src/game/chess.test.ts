import { describe, it, expect } from "vitest";
import { createChessState, applyMove, generateLegalMoves, type ChessState } from "./chess.js";

function players() {
  return [
    { id: "a", username: "Alice" }, // white
    { id: "b", username: "Bob" }, // black
  ];
}

function sq(file: string, rank: number): number {
  const col = file.charCodeAt(0) - 97;
  const row = 8 - rank;
  return row * 8 + col;
}

function emptyKingsOnly(state: ChessState) {
  state.board.fill(null);
  state.board[sq("e", 1)] = { color: "w", type: "k" };
  state.board[sq("e", 8)] = { color: "b", type: "k" };
}

describe("chess", () => {
  it("sets up 16 pieces per side, white to move", () => {
    const state = createChessState(players());
    expect(state.board.filter((p) => p?.color === "w")).toHaveLength(16);
    expect(state.board.filter((p) => p?.color === "b")).toHaveLength(16);
    expect(state.players[state.turnIndex].color).toBe("w");
  });

  it("allows a legal pawn double push and rejects an illegal pawn move", () => {
    const state = createChessState(players());
    const ok = applyMove(state, "a", sq("e", 2), sq("e", 4));
    expect(ok).toBe(true);
    expect(state.board[sq("e", 4)]?.type).toBe("p");
    expect(state.enPassantTarget).toBe(sq("e", 3));

    // Black tries to move a pawn 3 squares forward.
    const illegal = applyMove(state, "b", sq("d", 7), sq("d", 4));
    expect(illegal).toBe(false);
  });

  it("rejects a move by the wrong player", () => {
    const state = createChessState(players());
    const ok = applyMove(state, "b", sq("e", 7), sq("e", 5));
    expect(ok).toBe(false);
  });

  it("captures en passant", () => {
    const state = createChessState(players());
    emptyKingsOnly(state);
    state.board[sq("e", 5)] = { color: "w", type: "p" };
    state.board[sq("d", 7)] = { color: "b", type: "p" };
    state.turnIndex = 1; // black to move

    const push = applyMove(state, "b", sq("d", 7), sq("d", 5));
    expect(push).toBe(true);
    expect(state.enPassantTarget).toBe(sq("d", 6));

    const capture = applyMove(state, "a", sq("e", 5), sq("d", 6));
    expect(capture).toBe(true);
    expect(state.board[sq("d", 5)]).toBeNull(); // captured pawn removed
    expect(state.board[sq("d", 6)]?.color).toBe("w");
  });

  it("promotes a pawn to the requested piece", () => {
    const state = createChessState(players());
    emptyKingsOnly(state);
    state.board[sq("a", 7)] = { color: "w", type: "p" };
    const ok = applyMove(state, "a", sq("a", 7), sq("a", 8), "q");
    expect(ok).toBe(true);
    expect(state.board[sq("a", 8)]).toMatchObject({ color: "w", type: "q" });
  });

  it("castles kingside and moves the rook", () => {
    const state = createChessState(players());
    emptyKingsOnly(state);
    state.board[sq("h", 1)] = { color: "w", type: "r" };
    const ok = applyMove(state, "a", sq("e", 1), sq("g", 1));
    expect(ok).toBe(true);
    expect(state.board[sq("g", 1)]).toMatchObject({ color: "w", type: "k" });
    expect(state.board[sq("f", 1)]).toMatchObject({ color: "w", type: "r" });
    expect(state.board[sq("h", 1)]).toBeNull();
  });

  it("forbids a pinned piece from moving off the pin line", () => {
    const state = createChessState(players());
    emptyKingsOnly(state);
    state.board[sq("e", 2)] = { color: "w", type: "n" };
    state.board[sq("e", 8)] = { color: "b", type: "r" }; // pins the knight to the king along the e-file
    const legal = generateLegalMoves(state, "w").filter((m) => m.from === sq("e", 2));
    expect(legal).toHaveLength(0); // a knight can never stay on the file it's pinned along
    const ok = applyMove(state, "a", sq("e", 2), sq("c", 3));
    expect(ok).toBe(false);
  });

  it("detects checkmate (scholar's mate)", () => {
    const state = createChessState(players());
    const moves: [string, number, number][] = [
      ["a", sq("e", 2), sq("e", 4)],
      ["b", sq("e", 7), sq("e", 5)],
      ["a", sq("f", 1), sq("c", 4)],
      ["b", sq("b", 8), sq("c", 6)],
      ["a", sq("d", 1), sq("h", 5)],
      ["b", sq("g", 8), sq("f", 6)],
      ["a", sq("h", 5), sq("f", 7)],
    ];
    for (const [who, from, to] of moves) {
      const ok = applyMove(state, who, from, to);
      expect(ok).toBe(true);
    }
    expect(state.status).toBe("finished");
    expect(state.check).toBe(true);
    expect(state.winnerId).toBe("a");
    expect(state.draw).toBe(false);
  });

  it("rejects further moves once the game is finished", () => {
    const state = createChessState(players());
    state.status = "finished";
    state.winnerId = "a";
    const ok = applyMove(state, "b", sq("e", 7), sq("e", 5));
    expect(ok).toBe(false);
  });
});

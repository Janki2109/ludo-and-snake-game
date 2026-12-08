import { describe, it, expect } from "vitest";
import { createSLState, applyRoll, SNAKES, LADDERS } from "./snakesLadders.js";

function players() {
  return [
    { id: "a", username: "Alice", color: "red" },
    { id: "b", username: "Bob", color: "blue" },
  ];
}

describe("Snakes & Ladders engine", () => {
  it("moves a player forward by the roll", () => {
    const state = createSLState(players());
    applyRoll(state, "a", 4);
    expect(state.players[0].position).toBe(4);
  });

  it("does not advance turn on a six, and grants another roll", () => {
    const state = createSLState(players());
    applyRoll(state, "a", 6);
    expect(state.turnIndex).toBe(0);
  });

  it("advances turn when roll is not a six", () => {
    const state = createSLState(players());
    applyRoll(state, "a", 3);
    expect(state.turnIndex).toBe(1);
  });

  it("rejects a move from the wrong player", () => {
    const state = createSLState(players());
    applyRoll(state, "b", 4);
    expect(state.players[1].position).toBe(0);
  });

  it("slides down a snake", () => {
    const state = createSLState(players());
    state.players[0].position = 90;
    const { slid } = applyRoll(state, "a", 2); // lands on 92 -> snake to 88
    expect(SNAKES[92]).toBe(88);
    expect(state.players[0].position).toBe(88);
    expect(slid?.kind).toBe("snake");
  });

  it("climbs a ladder", () => {
    const state = createSLState(players());
    const { slid } = applyRoll(state, "a", 2); // lands on 2 -> ladder to 38
    expect(LADDERS[2]).toBe(38);
    expect(state.players[0].position).toBe(38);
    expect(slid?.kind).toBe("ladder");
  });

  it("requires an exact roll to finish at 100", () => {
    const state = createSLState(players());
    state.players[0].position = 98;
    applyRoll(state, "a", 5); // overshoots
    expect(state.players[0].position).toBe(98);
    expect(state.status).toBe("active");
  });

  it("declares a winner on exact roll to 100", () => {
    const state = createSLState(players());
    state.players[0].position = 98;
    applyRoll(state, "a", 2);
    expect(state.players[0].position).toBe(100);
    expect(state.status).toBe("finished");
    expect(state.winnerId).toBe("a");
  });
});

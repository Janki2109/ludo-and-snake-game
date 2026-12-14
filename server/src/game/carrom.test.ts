import { describe, it, expect } from "vitest";
import {
  createCarromState,
  takeShot,
  simulate,
  resolveCircleCollision,
  BOARD_SIZE,
  type CarromPiece,
} from "./carrom.js";

function players() {
  return [
    { id: "a", username: "Alice" }, // white
    { id: "b", username: "Bob" }, // black
  ];
}

function piece(overrides: Partial<CarromPiece>): CarromPiece {
  return { id: "p", kind: "white", x: 0, y: 0, vx: 0, vy: 0, pocketed: false, ...overrides };
}

describe("carrom physics", () => {
  it("decelerates a moving piece via friction until it stops", () => {
    const moving = piece({ id: "m", x: 500, y: 500, vx: 10, vy: 0 });
    const { pieces } = simulate([moving]);
    const result = pieces[0];
    expect(result.vx).toBe(0);
    expect(result.vy).toBe(0);
    expect(result.x).toBeGreaterThan(500); // it did travel before stopping
    expect(result.pocketed).toBe(false);
  });

  it("exchanges velocity along the normal in an equal-mass elastic collision", () => {
    // Two touching coins, a moving right into a stationary b.
    const a = piece({ id: "a", x: 490, y: 500, vx: 5, vy: 0 });
    const b = piece({ id: "b", x: 510, y: 500, vx: 0, vy: 0 }); // 20 apart, overlapping (radii sum to 28)
    resolveCircleCollision(a, b);
    // Head-on equal-mass elastic collision: velocities swap.
    expect(a.vx).toBeCloseTo(0, 5);
    expect(b.vx).toBeCloseTo(5, 5);
  });

  it("pockets a piece that reaches a corner", () => {
    const corner = piece({ id: "c", x: 100, y: 10, vx: -30, vy: -0.5 });
    const { pieces } = simulate([corner]);
    expect(pieces[0].pocketed).toBe(true);
  });

  it("bounces a piece off the board walls instead of leaving the board", () => {
    // Aimed at the middle of an edge (not a corner/pocket), moving fast.
    const wallHit = piece({ id: "w", x: 500, y: 980, vx: 0, vy: 15 });
    const { pieces } = simulate([wallHit]);
    const result = pieces[0];
    expect(result.pocketed).toBe(false);
    expect(result.y).toBeLessThanOrEqual(BOARD_SIZE);
    expect(result.y).toBeGreaterThanOrEqual(0);
  });
});

describe("carrom game flow", () => {
  it("sets up 3 white + 3 black coins + 1 queen, white to move", () => {
    const state = createCarromState(players());
    expect(state.pieces.filter((p) => p.kind === "white")).toHaveLength(3);
    expect(state.pieces.filter((p) => p.kind === "black")).toHaveLength(3);
    expect(state.pieces.filter((p) => p.kind === "queen")).toHaveLength(1);
    expect(state.players[state.turnIndex].color).toBe("white");
  });

  it("rejects a shot by the wrong player", () => {
    const state = createCarromState(players());
    const result = takeShot(state, "b", { startFraction: 0.5, angle: 0, power: 0.5 });
    expect(result).toBeNull();
  });

  it("rejects an out-of-range power", () => {
    const state = createCarromState(players());
    expect(takeShot(state, "a", { startFraction: 0.5, angle: 0, power: 0 })).toBeNull();
    expect(takeShot(state, "a", { startFraction: 0.5, angle: 0, power: 1.5 })).toBeNull();
  });

  it("passes the turn when a shot pockets nothing", () => {
    const state = createCarromState(players());
    // A tiny, gentle tap straight down the baseline — far from every coin and every corner.
    const result = takeShot(state, "a", { startFraction: 0.1, angle: Math.PI, power: 0.05 });
    expect(result).not.toBeNull();
    expect(state.turnIndex).toBe(1); // passed to black
  });

  it("keeps the turn when the mover pockets one of their own coins", () => {
    const state = createCarromState(players());
    // Pre-place a white coin exactly at a corner so it's pocketed on tick 0
    // regardless of the shot itself — isolates the turn-continuation rule
    // from needing to hand-aim a real trick shot.
    const whiteCoin = state.pieces.find((p) => p.kind === "white")!;
    whiteCoin.x = 0;
    whiteCoin.y = 0;
    const result = takeShot(state, "a", { startFraction: 0.1, angle: Math.PI, power: 0.05 });
    expect(result).not.toBeNull();
    expect(state.pieces.find((p) => p.id === whiteCoin.id)!.pocketed).toBe(true);
    expect(state.turnIndex).toBe(0); // same player continues
  });

  it("fouls when the striker itself is pocketed, and the turn still passes", () => {
    const state = createCarromState(players());
    // Aim the striker at the far corner (0,0) — a real, physically achievable
    // shot (steep enough to clear the rail before the pocket radius), not a
    // hand-faked result: this goes through the full simulate() physics.
    const startX = 200; // startFraction 0 -> BASELINE_X_RANGE[0]
    const startY = BOARD_SIZE - 60; // player 0's baseline
    const angle = Math.atan2(0 - startY, 0 - startX);
    const result = takeShot(state, "a", { startFraction: 0, angle, power: 1 });
    expect(result).not.toBeNull();
    expect(state.log.some((l) => l.includes("fouled"))).toBe(true);
    expect(state.turnIndex).toBe(1);
  });

  it("returns an uncovered queen to the center instead of keeping it pocketed", () => {
    const state = createCarromState(players());
    const queen = state.pieces.find((p) => p.kind === "queen")!;
    queen.x = 0;
    queen.y = 0; // pre-placed at a corner, pocketed on tick 0, no own coin pocketed alongside it
    const result = takeShot(state, "a", { startFraction: 0.1, angle: Math.PI, power: 0.05 });
    expect(result).not.toBeNull();
    const queenAfter = state.pieces.find((p) => p.kind === "queen")!;
    expect(queenAfter.pocketed).toBe(false);
    expect(queenAfter.x).toBe(BOARD_SIZE / 2);
    expect(state.players[0].queenCovered).toBe(false);
  });

  it("declares a winner once a color is fully cleared", () => {
    const state = createCarromState(players());
    // Pre-pocket two of white's three coins so the third pocket finishes the set.
    const whites = state.pieces.filter((p) => p.kind === "white");
    whites[0].pocketed = true;
    whites[1].pocketed = true;
    whites[2].x = 0;
    whites[2].y = 0; // pocketed on tick 0
    const result = takeShot(state, "a", { startFraction: 0.1, angle: Math.PI, power: 0.05 });
    expect(result).not.toBeNull();
    expect(state.status).toBe("finished");
    expect(state.winnerId).toBe("a");
  });

  it("rejects further shots once the game is finished", () => {
    const state = createCarromState(players());
    state.status = "finished";
    state.winnerId = "a";
    const result = takeShot(state, "b", { startFraction: 0.5, angle: 0, power: 0.5 });
    expect(result).toBeNull();
  });
});

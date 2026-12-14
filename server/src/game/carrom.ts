// A real, deterministic 2D physics simulation for Carrom — not a simulated/
// faked outcome. Scope is simplified from full tournament rules (see the
// comments below and the final project report): 2 players, 3 coins per
// color + 1 queen, a square board with 4 corner pockets, equal-mass elastic
// collisions, linear friction, and a simplified queen-cover / foul rule.
// Everything here is pure and side-effect-free except mutating the state
// object passed in, exactly like every other game engine in this project.

export type PieceKind = "striker" | "white" | "black" | "queen";
export type CarromColor = "white" | "black";

export interface CarromPlayer {
  id: string;
  username: string;
  color: CarromColor;
  queenCovered: boolean;
}

export interface CarromPiece {
  id: string;
  kind: PieceKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pocketed: boolean;
}

export interface TrajectoryFrame {
  id: string;
  x: number;
  y: number;
  pocketed: boolean;
}

export interface CarromState {
  players: CarromPlayer[];
  pieces: CarromPiece[]; // coins + queen only; the striker exists only during a shot
  turnIndex: number;
  winnerId: string | null;
  draw: boolean;
  status: "active" | "finished";
  log: string[];
}

export interface ShotInput {
  /** Striker start position along the mover's baseline, 0-1 fraction of the valid range. */
  startFraction: number;
  /** Shot direction in radians. */
  angle: number;
  /** Shot power, 0-1. */
  power: number;
}

export interface ShotResult {
  trajectory: TrajectoryFrame[][]; // one frame per sampled tick, each listing every piece still relevant
}

export const BOARD_SIZE = 1000;
const POCKET_RADIUS = 32;
const CORNER_ZONE_RADIUS = 130; // the funnel of rail cut away near each pocket mouth
const COIN_RADIUS = 14;
const STRIKER_RADIUS = 18;
const FRICTION = 0.98;
const STOP_EPS = 0.05;
const MAX_TICKS = 500;
const MAX_SPEED = 26;
const WALL_RESTITUTION = 0.9;
const COINS_PER_COLOR = 3;

const CORNERS: [number, number][] = [
  [0, 0],
  [BOARD_SIZE, 0],
  [0, BOARD_SIZE],
  [BOARD_SIZE, BOARD_SIZE],
];

const BASELINE_X_RANGE: [number, number] = [200, 800];
const PLAYER_BASELINE_Y = [BOARD_SIZE - 60, 60]; // player 0 at the bottom edge, player 1 at the top

function radiusFor(kind: PieceKind): number {
  return kind === "striker" ? STRIKER_RADIUS : COIN_RADIUS;
}

export function createCarromState(players: { id: string; username: string }[]): CarromState {
  const center = BOARD_SIZE / 2;
  const pieces: CarromPiece[] = [{ id: "queen", kind: "queen", x: center, y: center, vx: 0, vy: 0, pocketed: false }];
  const ringRadius = 40;
  for (let i = 0; i < COINS_PER_COLOR * 2; i++) {
    const angle = (i / (COINS_PER_COLOR * 2)) * Math.PI * 2;
    const kind: PieceKind = i % 2 === 0 ? "white" : "black";
    pieces.push({
      id: `${kind}-${i}`,
      kind,
      x: center + Math.cos(angle) * ringRadius,
      y: center + Math.sin(angle) * ringRadius,
      vx: 0,
      vy: 0,
      pocketed: false,
    });
  }

  return {
    players: players.slice(0, 2).map((p, i) => ({ id: p.id, username: p.username, color: i === 0 ? "white" : "black", queenCovered: false })),
    pieces,
    turnIndex: 0,
    winnerId: null,
    draw: false,
    status: "active",
    log: ["Game started. White moves first."],
  };
}

export function resolveCircleCollision(a: CarromPiece, b: CarromPiece) {
  if (a.pocketed || b.pocketed) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const minDist = radiusFor(a.kind) + radiusFor(b.kind);
  if (dist >= minDist) return;

  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;
  if (velAlongNormal > 0) return; // already separating

  // Equal-mass elastic collision: the normal component of velocity is exchanged.
  a.vx += velAlongNormal * nx;
  a.vy += velAlongNormal * ny;
  b.vx -= velAlongNormal * nx;
  b.vy -= velAlongNormal * ny;
}

/** Runs the physics simulation to completion (all pieces stopped or pocketed, or MAX_TICKS reached). */
export function simulate(initialPieces: CarromPiece[]): { pieces: CarromPiece[]; trajectory: TrajectoryFrame[][] } {
  const pieces = initialPieces.map((p) => ({ ...p }));
  const trajectory: TrajectoryFrame[][] = [];

  for (let tick = 0; tick < MAX_TICKS; tick++) {
    for (const p of pieces) {
      if (p.pocketed) continue;
      p.x += p.vx;
      p.y += p.vy;
    }

    for (const p of pieces) {
      if (p.pocketed) continue;
      const r = radiusFor(p.kind);

      // A real table's rail is cut away near each pocket's mouth — a ball
      // approaching at a shallow angle slides into the pocket rather than
      // bouncing off a straight rail that, physically, isn't there. Model
      // that by skipping the ordinary flat-wall bounce whenever the piece
      // is near a corner on both axes at once, and only pocket-checking
      // there instead.
      const inCornerZone = CORNERS.some(([cx, cy]) => Math.hypot(p.x - cx, p.y - cy) < CORNER_ZONE_RADIUS);

      if (!inCornerZone) {
        if (p.x - r < 0) {
          p.x = r;
          p.vx = -p.vx * WALL_RESTITUTION;
        } else if (p.x + r > BOARD_SIZE) {
          p.x = BOARD_SIZE - r;
          p.vx = -p.vx * WALL_RESTITUTION;
        }
        if (p.y - r < 0) {
          p.y = r;
          p.vy = -p.vy * WALL_RESTITUTION;
        } else if (p.y + r > BOARD_SIZE) {
          p.y = BOARD_SIZE - r;
          p.vy = -p.vy * WALL_RESTITUTION;
        }
      }

      let pocketedNow = false;
      for (const [cx, cy] of CORNERS) {
        if (Math.hypot(p.x - cx, p.y - cy) < POCKET_RADIUS) {
          p.pocketed = true;
          p.vx = 0;
          p.vy = 0;
          pocketedNow = true;
          break;
        }
      }

      // Missed the pocket mouth while in the corner zone — stop it gently
      // at the table edge instead of letting it fly off into negative/
      // out-of-bounds coordinates forever.
      if (!pocketedNow && inCornerZone) {
        if (p.x < r || p.x > BOARD_SIZE - r) {
          p.x = Math.max(r, Math.min(BOARD_SIZE - r, p.x));
          p.vx = 0;
        }
        if (p.y < r || p.y > BOARD_SIZE - r) {
          p.y = Math.max(r, Math.min(BOARD_SIZE - r, p.y));
          p.vy = 0;
        }
      }
    }

    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        resolveCircleCollision(pieces[i], pieces[j]);
      }
    }

    for (const p of pieces) {
      if (p.pocketed) continue;
      p.vx *= FRICTION;
      p.vy *= FRICTION;
      if (Math.hypot(p.vx, p.vy) < STOP_EPS) {
        p.vx = 0;
        p.vy = 0;
      }
    }

    if (tick % 3 === 0) {
      trajectory.push(pieces.map((p) => ({ id: p.id, x: Math.round(p.x), y: Math.round(p.y), pocketed: p.pocketed })));
    }

    const allStopped = pieces.every((p) => p.pocketed || (p.vx === 0 && p.vy === 0));
    if (allStopped) break;
  }

  trajectory.push(pieces.map((p) => ({ id: p.id, x: Math.round(p.x), y: Math.round(p.y), pocketed: p.pocketed })));
  return { pieces, trajectory };
}

/** Takes a shot for `playerId`; returns null (no mutation) if illegal. */
export function takeShot(state: CarromState, playerId: string, shot: ShotInput): ShotResult | null {
  if (state.status === "finished") return null;
  const current = state.players[state.turnIndex];
  if (!current || current.id !== playerId) return null;
  if (shot.power <= 0 || shot.power > 1) return null;

  const [minX, maxX] = BASELINE_X_RANGE;
  const startX = minX + Math.max(0, Math.min(1, shot.startFraction)) * (maxX - minX);
  const startY = PLAYER_BASELINE_Y[state.turnIndex];
  const speed = shot.power * MAX_SPEED;

  const striker: CarromPiece = {
    id: "striker",
    kind: "striker",
    x: startX,
    y: startY,
    vx: Math.cos(shot.angle) * speed,
    vy: Math.sin(shot.angle) * speed,
    pocketed: false,
  };

  const before = new Map(state.pieces.map((p) => [p.id, p.pocketed]));
  const { pieces: resultPieces, trajectory } = simulate([...state.pieces.map((p) => ({ ...p })), striker]);

  const strikerResult = resultPieces.find((p) => p.id === "striker")!;
  const coinResults = resultPieces.filter((p) => p.id !== "striker");

  const newlyPocketed = coinResults.filter((p) => p.pocketed && !before.get(p.id));
  const ownColor = current.color;
  const ownPocketedCount = newlyPocketed.filter((p) => p.kind === ownColor).length;
  const queenJustPocketed = newlyPocketed.some((p) => p.kind === "queen");
  const foul = strikerResult.pocketed;

  // Persist the settled coin/queen positions (never the striker — it's
  // re-placed fresh every turn).
  state.pieces = coinResults;

  if (queenJustPocketed) {
    if (ownPocketedCount > 0) {
      current.queenCovered = true;
      state.log.push(`${current.username} pocketed the queen and covered it.`);
    } else {
      const queen = state.pieces.find((p) => p.id === "queen")!;
      queen.pocketed = false;
      queen.x = BOARD_SIZE / 2;
      queen.y = BOARD_SIZE / 2;
      queen.vx = 0;
      queen.vy = 0;
      state.log.push(`${current.username} pocketed the queen but didn't cover it — it's back on the board.`);
    }
  }

  if (foul) {
    state.log.push(`${current.username} fouled (pocketed the striker) — turn passes.`);
  } else if (newlyPocketed.length > 0) {
    const names = newlyPocketed.map((p) => p.kind).join(", ");
    state.log.push(`${current.username} pocketed: ${names}.`);
  } else {
    state.log.push(`${current.username}'s shot pocketed nothing.`);
  }

  const whiteRemaining = state.pieces.filter((p) => p.kind === "white" && !p.pocketed).length;
  const blackRemaining = state.pieces.filter((p) => p.kind === "black" && !p.pocketed).length;
  const whitePlayer = state.players.find((p) => p.color === "white")!;
  const blackPlayer = state.players.find((p) => p.color === "black")!;

  if (whiteRemaining === 0 && blackRemaining === 0) {
    state.status = "finished";
    state.draw = true;
    state.log.push("Both colors cleared on the same shot — it's a draw!");
  } else if (whiteRemaining === 0) {
    state.status = "finished";
    state.winnerId = whitePlayer.id;
    state.log.push(`${whitePlayer.username} cleared all their coins and wins!`);
  } else if (blackRemaining === 0) {
    state.status = "finished";
    state.winnerId = blackPlayer.id;
    state.log.push(`${blackPlayer.username} cleared all their coins and wins!`);
  } else if (!foul && ownPocketedCount > 0) {
    // Pocketing your own color (or a covered queen) earns another turn.
  } else {
    state.turnIndex = (state.turnIndex + 1) % state.players.length;
  }

  return { trajectory };
}

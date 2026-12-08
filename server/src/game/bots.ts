import type { BotDifficulty } from "../rooms/RoomManager.js";
import { movableTokens, globalCellOf, SAFE_CELLS, TRACK_LENGTH, type LudoPlayer, type LudoState, type LudoToken } from "./ludo.js";

/**
 * Picks which token a bot should move, given it already rolled `roll` and has
 * at least one legal move (caller is expected to have checked movableTokens.length > 0).
 */
export function chooseLudoMove(state: LudoState, player: LudoPlayer, roll: number, difficulty: BotDifficulty): LudoToken {
  const options = movableTokens(player, roll);
  if (options.length === 1) return options[0];

  if (difficulty === "easy") {
    return options[Math.floor(Math.random() * options.length)];
  }

  const opponents = state.players.filter((p) => p.color !== player.color);

  function wouldCapture(token: LudoToken): boolean {
    const dest = token.progress === -1 ? 0 : token.progress + roll;
    if (dest >= TRACK_LENGTH) return false;
    const myCell = globalCellOf(player.color, dest);
    if (myCell === null || SAFE_CELLS.has(myCell)) return false;
    return opponents.some((op) =>
      op.tokens.some((t) => t.progress >= 0 && t.progress < TRACK_LENGTH && globalCellOf(op.color, t.progress) === myCell)
    );
  }

  function landsSafe(token: LudoToken): boolean {
    const dest = token.progress === -1 ? 0 : token.progress + roll;
    if (dest >= TRACK_LENGTH) return true; // home column / finish is always safe
    const cell = globalCellOf(player.color, dest);
    return cell !== null && SAFE_CELLS.has(cell);
  }

  function isAtRisk(token: LudoToken): boolean {
    if (token.progress < 0 || token.progress >= TRACK_LENGTH) return false;
    const cell = globalCellOf(player.color, token.progress);
    if (cell === null || SAFE_CELLS.has(cell)) return false;
    return opponents.some((op) =>
      op.tokens.some((t) => {
        if (t.progress < 0 || t.progress >= TRACK_LENGTH) return false;
        for (let r = 1; r <= 6; r++) {
          const dest = t.progress + r;
          if (dest < TRACK_LENGTH && globalCellOf(op.color, dest) === cell) return true;
        }
        return false;
      })
    );
  }

  // Medium: prefer captures, then advancing the furthest token.
  // Hard: prefer getting a token out of danger, then captures, then safe cells, then furthest advance.
  const scored = options.map((t) => {
    let score = 0;
    if (wouldCapture(t)) score += 50;
    if (difficulty === "hard" && isAtRisk(t)) score += 40;
    if (landsSafe(t)) score += 10;
    score += t.progress; // prefer tokens already further along
    if (t.progress === -1 && roll === 6) score += 5; // getting a new token out is decent
    return { token: t, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].token;
}

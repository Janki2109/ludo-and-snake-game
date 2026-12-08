export type LudoColor = "red" | "green" | "yellow" | "blue";

export const START_OFFSET: Record<LudoColor, number> = { red: 0, green: 13, yellow: 26, blue: 39 };
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const TRACK_LENGTH = 51;
export const FINISH_PROGRESS = 57;

export const PATH: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

const HOME_COLUMNS: Record<LudoColor, [number, number][]> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
};

const YARD_ORIGIN: Record<LudoColor, [number, number]> = {
  red: [0, 0],
  green: [0, 9],
  yellow: [9, 9],
  blue: [9, 0],
};

const YARD_OFFSETS: [number, number][] = [[1, 1], [1, 4], [4, 1], [4, 4]];

export function globalCellOf(color: LudoColor, progress: number): number | null {
  if (progress < 0 || progress >= TRACK_LENGTH) return null;
  return (START_OFFSET[color] + progress) % 52;
}

export function tokenCoords(color: LudoColor, progress: number, tokenIndex: number): [number, number] {
  if (progress === -1) {
    const [oy, ox] = YARD_ORIGIN[color];
    const [dy, dx] = YARD_OFFSETS[tokenIndex % 4];
    return [oy + dy, ox + dx];
  }
  if (progress === FINISH_PROGRESS) return [7, 7];
  if (progress < TRACK_LENGTH) {
    const idx = globalCellOf(color, progress)!;
    return PATH[idx];
  }
  return HOME_COLUMNS[color][progress - TRACK_LENGTH];
}

export const COLOR_HEX: Record<LudoColor, string> = {
  red: "#e23b3b",
  green: "#2fa84f",
  yellow: "#f2c200",
  blue: "#2b6fe0",
};

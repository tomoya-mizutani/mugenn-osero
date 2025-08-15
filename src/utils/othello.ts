export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

const DIRS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export type Board = number[][];

export function cloneBoard(b: Board): Board {
  return b.map(row => [...row]);
}

export function initBoard(n: number): Board {
  const b = Array.from({ length: n }, () => Array(n).fill(EMPTY));
  const mid1 = n / 2 - 1, mid2 = n / 2; // works for even n
  b[mid1][mid1] = WHITE;
  b[mid2][mid2] = WHITE;
  b[mid1][mid2] = BLACK;
  b[mid2][mid1] = BLACK;
  return b;
}

export function inside(n: number, r: number, c: number): boolean {
  return r >= 0 && r < n && c >= 0 && c < n;
}

export function opponent(p: number): number {
  return p === BLACK ? WHITE : BLACK;
}

export function tilesToFlip(board: Board, r: number, c: number, player: number): Array<[number, number]> {
  const n = board.length;
  if (!inside(n, r, c) || board[r][c] !== EMPTY) return [];
  const flips: Array<[number, number]> = [];
  for (const [dr, dc] of DIRS) {
    let rr = r + dr, cc = c + dc;
    const temp: Array<[number, number]> = [];
    while (inside(n, rr, cc) && board[rr][cc] === opponent(player)) {
      temp.push([rr, cc]);
      rr += dr; cc += dc;
    }
    if (inside(n, rr, cc) && board[rr][cc] === player && temp.length > 0) {
      flips.push(...temp);
    }
  }
  return flips;
}

export function validMoves(board: Board, player: number): Array<{ r: number; c: number; flips: Array<[number, number]> }> {
  const n = board.length;
  const moves: Array<{ r: number; c: number; flips: Array<[number, number]> }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const flips = tilesToFlip(board, r, c, player);
      if (flips.length > 0) moves.push({ r, c, flips });
    }
  }
  return moves;
}

export function applyMove(board: Board, r: number, c: number, player: number): { board: Board; flips: Array<[number, number]> } | null {
  const b = cloneBoard(board);
  const flips = tilesToFlip(b, r, c, player);
  if (flips.length === 0) return null;
  b[r][c] = player;
  for (const [rr, cc] of flips) {
    b[rr][cc] = player;
  }
  return { board: b, flips };
}

export interface ExpandResult {
  board: Board;
  expansionsDone: number;
  expanded: boolean;
  newPExpand: number;
  pad: number;
  delta: number;
}

export function expandBoardIfNeeded(board: Board, lastMove: { r: number; c: number } | null, expansionsDone: number, pExpand: number): ExpandResult {
  const n = board.length;
  if (!lastMove) return { board, expansionsDone, expanded: false, newPExpand: pExpand, pad: 0, delta: 0 };
  const { r, c } = lastMove;
  const isCorner = (r === 0 && c === 0) || (r === 0 && c === n - 1) || (r === n - 1 && c === 0) || (r === n - 1 && c === n - 1);
  if (!isCorner) return { board, expansionsDone, expanded: false, newPExpand: pExpand, pad: 0, delta: 0 };

  if (Math.random() >= pExpand) return { board, expansionsDone, expanded: false, newPExpand: pExpand, pad: 0, delta: 0 };

  const deltas = [2, 4, 6];
  const delta = deltas[Math.floor(Math.random() * deltas.length)];
  const newN = n + delta;
  const pad = delta / 2; // integer since delta is even
  const nb = Array.from({ length: newN }, () => Array(newN).fill(EMPTY));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      nb[i + pad][j + pad] = board[i][j];
    }
  }
  return { board: nb, expansionsDone: expansionsDone + 1, expanded: true, newPExpand: pExpand * 0.75, pad, delta };
}

export function countStones(board: Board): { black: number; white: number } {
  let black = 0, white = 0;
  for (const row of board) {
    for (const v of row) {
      if (v === BLACK) black++; else if (v === WHITE) white++;
    }
  }
  return { black, white };
}

import React, { useMemo } from 'react';
import Disc from './Disc';
import { EMPTY, validMoves } from '../utils/othello';

interface BoardProps {
  board: number[][];
  onCellClick: (r: number, c: number) => void;
  lastMove: { r: number; c: number } | null;
  turn: number;
  humanColor: number;
  cellSize: number;
}

export default function Board({ board, onCellClick, lastMove, turn, humanColor, cellSize }: BoardProps) {
  const n = board.length;
  const moves = useMemo(() => validMoves(board, humanColor), [board, humanColor]);
  const markers = new Set(moves.map(m => `${m.r},${m.c}`));

  return (
    <div
      className="bg-emerald-700 rounded-2xl p-2 shadow-inner"
      style={{ width: n * cellSize + 16, maxWidth: '100%', overflowX: 'auto' }}
    >
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((v, c) => {
            const isLast = lastMove && lastMove.r === r && lastMove.c === c;
            return (
              <div
                key={`${r}-${c}`}
                className={`relative select-none aspect-square rounded ${v === EMPTY ? 'bg-emerald-600' : 'bg-emerald-600'} ${turn === humanColor ? 'cursor-pointer' : ''}`}
                onClick={() => onCellClick(r, c)}
                style={{ width: cellSize, height: cellSize }}
              >
                {/* grid lines */}
                <div className="absolute inset-0 rounded border border-emerald-800" />
                {/* valid move marker (only show on empty) */}
                {v === EMPTY && turn === humanColor && markers.has(`${r},${c}`) && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-neutral-200 opacity-80" />
                  </div>
                )}
                {v !== EMPTY && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Disc color={v} highlight={isLast} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

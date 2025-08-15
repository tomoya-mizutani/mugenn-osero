import React, { useEffect, useMemo, useState } from 'react';
import Board from './Board';
import EndModal from './EndModal';
import {
  BLACK,
  WHITE,
  opponent,
  initBoard,
  applyMove,
  expandBoardIfNeeded,
  countStones,
  validMoves,
} from '../utils/othello';

export default function InfiniteOthello() {
  const [board, setBoard] = useState(() => initBoard(8));
  const [turn, setTurn] = useState(BLACK); // human default
  const [humanColor, setHumanColor] = useState(BLACK);
  const [lastMove, setLastMove] = useState<{ r: number; c: number } | null>(null);
  const [expansions, setExpansions] = useState(0);

  const [basePExpand, setBasePExpand] = useState(0.3);
  const [pExpand, setPExpand] = useState(0.3);

  const [message, setMessage] = useState('Black to move');
  const [gameOver, setGameOver] = useState(false);
  const [appMode, setAppMode] = useState<'play' | 'lobby'>('play');

  const n = board.length;

  const scores = useMemo(() => countStones(board), [board]);

  useEffect(() => {
    if (gameOver) return;
    const mBlack = validMoves(board, BLACK);
    const mWhite = validMoves(board, WHITE);
    if (mBlack.length === 0 && mWhite.length === 0) {
      setGameOver(true);
      const { black, white } = scores;
      if (black > white) setMessage('Game over: Black wins');
      else if (white > black) setMessage('Game over: White wins');
      else setMessage('Game over: Draw');
      setPExpand(basePExpand);
    }
  }, [board, scores, gameOver, basePExpand]);

  function reset(newHuman = BLACK) {
    setBoard(initBoard(8));
    setTurn(BLACK);
    setHumanColor(newHuman);
    setLastMove(null);
    setExpansions(0);
    setMessage('Black to move');
    setGameOver(false);
    setAppMode('play');
    setPExpand(basePExpand);
  }

  function handleCellClick(r: number, c: number) {
    if (gameOver || appMode !== 'play') return;
    if (turn !== humanColor) return;
    const result = applyMove(board, r, c, turn);
    if (!result) return;
    let nb = result.board;
    let ln = { r, c };

    const exp = expandBoardIfNeeded(nb, ln, expansions, pExpand);
    nb = exp.board;
    if (exp.expanded) {
      ln = { r: ln.r + exp.pad, c: ln.c + exp.pad };
      setExpansions(exp.expansionsDone);
      setPExpand(exp.newPExpand);
      setMessage(
        `Board expanded by +${exp.delta} → ${nb.length}x${nb.length}! (next p≈${Math.round(
          exp.newPExpand * 100
        )}%)`
      );
    }

    setBoard(nb);
    setLastMove(ln);

    const next = opponent(turn);
    const nextMoves = validMoves(nb, next);
    if (nextMoves.length === 0) {
      const backMoves = validMoves(nb, turn);
      if (backMoves.length === 0) {
        setTurn(next);
      } else {
        setMessage('Opponent has no legal moves. Your turn again.');
        setTurn(turn);
      }
    } else {
      setTurn(next);
    }
  }

  useEffect(() => {
    if (gameOver || appMode !== 'play') return;
    if (turn === humanColor) return;
    const all = validMoves(board, turn);
    if (all.length === 0) {
      setMessage('You have a move; CPU passes.');
      setTurn(opponent(turn));
      return;
    }
    const best: typeof all = [];
    let bestScore = -1;
    for (const m of all) {
      const score = m.flips.length;
      if (score > bestScore) {
        bestScore = score;
        best.length = 0;
        best.push(m);
      } else if (score === bestScore) {
        best.push(m);
      }
    }
    const choice = best[Math.floor(Math.random() * best.length)];
    const t = setTimeout(() => {
      const result = applyMove(board, choice.r, choice.c, turn);
      if (!result) {
        setTurn(opponent(turn));
        return;
      }
      let nb = result.board;
      let ln = { r: choice.r, c: choice.c };

      const exp = expandBoardIfNeeded(nb, ln, expansions, pExpand);
      nb = exp.board;
      if (exp.expanded) {
        ln = { r: ln.r + exp.pad, c: ln.c + exp.pad };
        setExpansions(exp.expansionsDone);
        setPExpand(exp.newPExpand);
        setMessage(
          `Board expanded by +${exp.delta} → ${nb.length}x${nb.length}! (next p≈${Math.round(
            exp.newPExpand * 100
          )}%)`
        );
      } else {
        setMessage('Your move');
      }

      setBoard(nb);
      setLastMove(ln);

      const next = opponent(turn);
      const nextMoves = validMoves(nb, next);
      if (nextMoves.length === 0) {
        const backMoves = validMoves(nb, turn);
        if (backMoves.length === 0) {
          setTurn(next);
        } else {
          setMessage('You move again (CPU has no legal moves).');
          setTurn(opponent(next));
        }
      } else {
        setTurn(next);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [turn, humanColor, board, gameOver, expansions, pExpand, appMode]);

  const cellSize = useMemo(() => {
    if (n <= 8) return 48;
    if (n <= 12) return 40;
    if (n <= 18) return 34;
    return 28;
  }, [n]);

  const { black, white } = scores;

  if (appMode === 'lobby') {
    return (
      <div className="w-full min-h-screen p-4 md:p-6 bg-neutral-100 text-neutral-900 grid place-items-center">
        <div className="bg-white rounded-2xl shadow p-6 w-full max-w-md space-y-4">
          <h1 className="text-2xl font-bold">Infinite Othello – ロビー</h1>
          <p className="text-sm text-neutral-600">角を取ると{Math.round(pExpand * 100)}%で盤面が拡張（拡張のたびに確率×0.75）。サイズ拡張は毎回 +2/+4/+6 のいずれか（ランダム）。</p>
          <div className="space-y-2">
            <label className="text-sm">基準拡張確率: {Math.round(basePExpand * 100)}%</label>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(basePExpand * 100)}
              onChange={e => setBasePExpand(parseInt(e.target.value) / 100)}
              className="w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => reset(BLACK)}
              className="px-3 py-2 rounded-2xl bg-neutral-900 text-white text-sm shadow"
            >
              黒で開始
            </button>
            <button
              onClick={() => reset(WHITE)}
              className="px-3 py-2 rounded-2xl bg-white border text-sm shadow"
            >
              白で開始
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen p-4 md:p-6 bg-neutral-100 text-neutral-900">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Infinite Othello – Mock</h1>
            <p className="text-sm text-neutral-600">Corner → current {Math.round(pExpand * 100)}% (base {Math.round(basePExpand * 100)}%) | ×0.75 after each expansion | Size step: +2/+4/+6 (random)</p>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            <button onClick={() => reset(humanColor)} className="px-3 py-2 rounded-2xl bg-neutral-900 text-white text-sm shadow">Reset</button>
            <button onClick={() => reset(opponent(humanColor))} className="px-3 py-2 rounded-2xl bg-white border text-sm shadow">Swap Sides & Reset</button>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="col-span-2 md:col-span-2">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1"><DiscInfo color={BLACK} count={black} /></span>
                <span className="inline-flex items-center gap-1"><DiscInfo color={WHITE} count={white} /></span>
              </div>
              <span className="text-sm text-neutral-700">{gameOver ? message : turn === humanColor ? 'Your turn' : 'CPU thinking...'}</span>
            </div>

            <Board
              board={board}
              lastMove={lastMove}
              onCellClick={handleCellClick}
              turn={turn}
              humanColor={humanColor}
              cellSize={cellSize}
            />

            <p className="mt-2 text-xs text-neutral-600">Valid moves shown as small dots on your turn.</p>
          </div>

          <aside className="col-span-2 md:col-span-1 bg-white rounded-2xl shadow p-3">
            <h2 className="font-semibold mb-2">Settings</h2>
            <div className="text-xs text-neutral-700 mb-2">
              <div>現在の拡張確率（この対局中）: <b>{Math.round(pExpand * 100)}%</b></div>
              <div>基準拡張確率（次の対局から）:</div>
            </div>
            <div className="mb-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(basePExpand * 100)}
                onChange={e => setBasePExpand(parseInt(e.target.value) / 100)}
                className="w-full"
              />
              <div className="text-xs text-neutral-500">現在: {Math.round(basePExpand * 100)}%（対局開始時に反映）</div>
            </div>
            <div className="text-xs text-neutral-600 space-y-1">
              <p>• Expansion triggers only when a corner is taken, then rolls chance.</p>
              <p>• After each expansion, current probability decreases (×0.75). It resets to base after the match.</p>
              <p>• Size increase per expansion is randomly chosen from +2, +4, or +6.</p>
              <p>• CPU plays greedy (max flips). No opening book.</p>
            </div>
          </aside>
        </section>

        <footer className="text-xs text-neutral-500">
          Built for quick feel. Known limitations: no undo, no timed turns, no persistence. Feedback welcome!
        </footer>
      </div>

      {gameOver && (
        <EndModal
          black={black}
          white={white}
          onReplay={() => reset(humanColor)}
          onQuit={() => setAppMode('lobby')}
        />
      )}
    </div>
  );
}

function DiscInfo({ color, count }: { color: number; count: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <svg width="16" height="16">
        <circle cx="8" cy="8" r="8" fill={color === BLACK ? '#000' : '#fff'} stroke="#000" />
      </svg>
      <b>{count}</b>
    </span>
  );
}

import React, { useEffect, useMemo, useState } from "react";

// Infinite Othello – minimal playable mock with board expansion
// Update (2025-08-14):
// - Remove max expansion limit.
// - On each successful expansion, expansion probability *= 0.75.
// - Size growth: each expansion increases board by +2/+4/+6 at random.
// - After a match ends, current expansion probability resets to the base value.

const EMPTY = 0;
const BLACK = 1; // Human default
const WHITE = 2; // CPU default
const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],          [0, 1],
  [1, -1],  [1, 0], [1, 1],
];

function cloneBoard(b){
  return b.map(row => row.slice());
}

function initBoard(n){
  const b = Array.from({length:n},()=>Array(n).fill(EMPTY));
  const mid1 = n/2 - 1, mid2 = n/2; // works for even n
  b[mid1][mid1] = WHITE;
  b[mid2][mid2] = WHITE;
  b[mid1][mid2] = BLACK;
  b[mid2][mid1] = BLACK;
  return b;
}

function inside(n, r, c){
  return r>=0 && r<n && c>=0 && c<n;
}

function opponent(p){
  return p === BLACK ? WHITE : BLACK;
}

function tilesToFlip(board, r, c, player){
  const n = board.length;
  if(!inside(n,r,c) || board[r][c] !== EMPTY) return [];
  const flips = [];
  for(const [dr,dc] of DIRS){
    let rr = r+dr, cc = c+dc;
    const temp = [];
    while(inside(n,rr,cc) && board[rr][cc] === opponent(player)){
      temp.push([rr,cc]);
      rr+=dr; cc+=dc;
    }
    if(inside(n,rr,cc) && board[rr][cc] === player && temp.length>0){
      flips.push(...temp);
    }
  }
  return flips;
}

function validMoves(board, player){
  const n = board.length;
  const moves = [];
  for(let r=0;r<n;r++){
    for(let c=0;c<n;c++){
      const flips = tilesToFlip(board,r,c,player);
      if(flips.length>0) moves.push({r,c,flips});
    }
  }
  return moves;
}

function applyMove(board, r, c, player){
  const b = cloneBoard(board);
  const flips = tilesToFlip(b,r,c,player);
  if(flips.length===0) return null;
  b[r][c] = player;
  for(const [rr,cc] of flips){
    b[rr][cc] = player;
  }
  return {board:b, flips};
}

function expandBoardIfNeeded(board, lastMove, expansionsDone, pExpand){
  const n = board.length;
  if(!lastMove) return {board, expansionsDone, expanded:false, newPExpand:pExpand, pad:0, delta:0};
  const {r,c} = lastMove;
  const isCorner = (r===0 && c===0) || (r===0 && c===n-1) || (r===n-1 && c===0) || (r===n-1 && c===n-1);
  if(!isCorner) return {board, expansionsDone, expanded:false, newPExpand:pExpand, pad:0, delta:0};

  if(Math.random() >= pExpand) return {board, expansionsDone, expanded:false, newPExpand:pExpand, pad:0, delta:0};

  // choose random delta from {2,4,6}
  const deltas = [2,4,6];
  const delta = deltas[Math.floor(Math.random()*deltas.length)];
  const newN = n + delta;
  const pad = delta / 2; // integer since delta is even
  const nb = Array.from({length:newN},()=>Array(newN).fill(EMPTY));
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){
      nb[i+pad][j+pad] = board[i][j];
    }
  }
  return {board: nb, expansionsDone: expansionsDone+1, expanded:true, newPExpand: pExpand * 0.75, pad, delta};
}

function countStones(board){
  let b=0,w=0;
  for(const row of board){
    for(const v of row){
      if(v===BLACK) b++; else if(v===WHITE) w++;
    }
  }
  return {black:b, white:w};
}

export default function InfiniteOthello(){
  const [board, setBoard] = useState(()=>initBoard(8));
  const [turn, setTurn] = useState(BLACK); // human default
  const [humanColor, setHumanColor] = useState(BLACK);
  const [lastMove, setLastMove] = useState(null); // {r,c}
  const [expansions, setExpansions] = useState(0);

  // Base expansion probability (user-configurable), and current in-match probability (decays)
  const [basePExpand, setBasePExpand] = useState(0.3);
  const [pExpand, setPExpand] = useState(0.3);

  const [message, setMessage] = useState("Black to move");
  const [gameOver, setGameOver] = useState(false);
  const [appMode, setAppMode] = useState('play'); // 'play' | 'lobby'

  const n = board.length;

  const movesThisTurn = useMemo(()=>validMoves(board, turn), [board, turn]);
  const scores = useMemo(()=>countStones(board), [board]);

  useEffect(()=>{
    if(gameOver) return;
    const mBlack = validMoves(board, BLACK);
    const mWhite = validMoves(board, WHITE);
    if(mBlack.length===0 && mWhite.length===0){
      setGameOver(true);
      const {black,white} = scores;
      if(black>white) setMessage("Game over: Black wins");
      else if(white>black) setMessage("Game over: White wins");
      else setMessage("Game over: Draw");
      // Reset current (decayed) probability back to base after the match
      setPExpand(basePExpand);
    }
  },[board, scores, gameOver, basePExpand]);

  function reset(newHuman=BLACK){
    setBoard(initBoard(8));
    setTurn(BLACK);
    setHumanColor(newHuman);
    setLastMove(null);
    setExpansions(0);
    setMessage("Black to move");
    setGameOver(false);
    setAppMode('play');
    // also ensure current prob = base at the start of a new game
    setPExpand(basePExpand);
  }

  function handleCellClick(r,c){
    if(gameOver || appMode!== 'play') return;
    if(turn !== humanColor) return; // not human turn
    const result = applyMove(board, r, c, turn);
    if(!result) return;
    let nb = result.board;
    let ln = {r,c};

    // maybe expand
    const exp = expandBoardIfNeeded(nb, ln, expansions, pExpand);
    nb = exp.board;
    if(exp.expanded){
      // adjust last move position after padding
      ln = {r: ln.r + exp.pad, c: ln.c + exp.pad};
      setExpansions(exp.expansionsDone);
      setPExpand(exp.newPExpand);
      setMessage(`Board expanded by +${exp.delta} → ${nb.length}x${nb.length}! (next p≈${Math.round(exp.newPExpand*100)}%)`);
    }

    setBoard(nb);
    setLastMove(ln);

    // next turn logic (pass handling + CPU auto move)
    const next = opponent(turn);
    const nextMoves = validMoves(nb, next);
    if(nextMoves.length===0){
      const backMoves = validMoves(nb, turn);
      if(backMoves.length===0){
        setTurn(next); // will trigger gameOver effect
      } else {
        setMessage("Opponent has no legal moves. Your turn again.");
        setTurn(turn); // stay
      }
    } else {
      setTurn(next);
    }
  }

  // CPU move (greedy: max flips, break ties randomly)
  useEffect(()=>{
    if(gameOver || appMode!== 'play') return;
    if(turn === humanColor) return;
    const all = validMoves(board, turn);
    if(all.length===0){
      // pass back to human
      setMessage("You have a move; CPU passes.");
      setTurn(opponent(turn));
      return;
    }
    // pick greedy
    const best = [];
    let bestScore = -1;
    for(const m of all){
      const score = m.flips.length;
      if(score>bestScore){ bestScore = score; best.length=0; best.push(m); }
      else if(score===bestScore){ best.push(m); }
    }
    const choice = best[Math.floor(Math.random()*best.length)];
    // small delay for UX
    const t = setTimeout(()=>{
      const result = applyMove(board, choice.r, choice.c, turn);
      if(!result){ setTurn(opponent(turn)); return; }
      let nb = result.board;
      let ln = {r:choice.r, c:choice.c};

      // maybe expand
      const exp = expandBoardIfNeeded(nb, ln, expansions, pExpand);
      nb = exp.board;
      if(exp.expanded){
        ln = {r: ln.r + exp.pad, c: ln.c + exp.pad};
        setExpansions(exp.expansionsDone);
        setPExpand(exp.newPExpand);
        setMessage(`Board expanded by +${exp.delta} → ${nb.length}x${nb.length}! (next p≈${Math.round(exp.newPExpand*100)}%)`);
      } else {
        setMessage("Your move");
      }

      setBoard(nb);
      setLastMove(ln);

      const next = opponent(turn);
      const nextMoves = validMoves(nb, next);
      if(nextMoves.length===0){
        const backMoves = validMoves(nb, turn);
        if(backMoves.length===0){
          setTurn(next); // triggers end check
        } else {
          setMessage("You move again (CPU has no legal moves).");
          setTurn(opponent(next)); // back to human
        }
      } else {
        setTurn(next);
      }
    }, 350);
    return ()=>clearTimeout(t);
  }, [turn, humanColor, board, gameOver, expansions, pExpand, appMode]);

  const cellSize = useMemo(()=>{
    if(n<=8) return 48;
    if(n<=12) return 40;
    if(n<=18) return 34;
    return 28; // keep larger boards usable
  }, [n]);

  const {black, white} = scores;

  if(appMode === 'lobby'){
    return (
      <div className="w-full min-h-screen p-4 md:p-6 bg-neutral-100 text-neutral-900 grid place-items-center">
        <div className="bg-white rounded-2xl shadow p-6 w-full max-w-md space-y-4">
          <h1 className="text-2xl font-bold">Infinite Othello – ロビー</h1>
          <p className="text-sm text-neutral-600">角を取ると{Math.round(pExpand*100)}%で盤面が拡張（拡張のたびに確率×0.75）。サイズ拡張は毎回 +2/+4/+6 のいずれか（ランダム）。</p>
          <div className="space-y-2">
            <label className="text-sm">基準拡張確率: {Math.round(basePExpand*100)}%</label>
            <input type="range" min={0} max={100} value={Math.round(basePExpand*100)} onChange={(e)=>setBasePExpand(parseInt(e.target.value)/100)} className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={()=>reset(BLACK)} className="px-3 py-2 rounded-2xl bg-neutral-900 text-white text-sm shadow">黒で開始</button>
            <button onClick={()=>reset(WHITE)} className="px-3 py-2 rounded-2xl bg-white border text-sm shadow">白で開始</button>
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
            <p className="text-sm text-neutral-600">Corner → current {Math.round(pExpand*100)}% (base {Math.round(basePExpand*100)}%) | ×0.75 after each expansion | Size step: +2/+4/+6 (random)</p>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            <button onClick={()=>reset(humanColor)} className="px-3 py-2 rounded-2xl bg-neutral-900 text-white text-sm shadow">Reset</button>
            <button onClick={()=>reset(opponent(humanColor))} className="px-3 py-2 rounded-2xl bg-white border text-sm shadow">Swap Sides & Reset</button>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="col-span-2 md:col-span-2">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1"><Disc color={BLACK}/> <b>{black}</b></span>
                <span className="inline-flex items-center gap-1"><Disc color={WHITE}/> <b>{white}</b></span>
              </div>
              <span className="text-sm text-neutral-700">{gameOver ? message : (turn===humanColor? "Your turn" : "CPU thinking...")}</span>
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
              <div>現在の拡張確率（この対局中）: <b>{Math.round(pExpand*100)}%</b></div>
              <div>基準拡張確率（次の対局から）:</div>
            </div>
            <div className="mb-3">
              <input type="range" min={0} max={100} value={Math.round(basePExpand*100)} onChange={(e)=>setBasePExpand(parseInt(e.target.value)/100)} className="w-full" />
              <div className="text-xs text-neutral-500">現在: {Math.round(basePExpand*100)}%（対局開始時に反映）</div>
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
          humanColor={humanColor}
          onReplay={()=>reset(humanColor)}
          onQuit={()=>setAppMode('lobby')}
        />
      )}
    </div>
  );
}

function Board({board, onCellClick, lastMove, turn, humanColor, cellSize}){
  const n = board.length;
  const moves = useMemo(()=>validMoves(board, humanColor), [board, humanColor]);
  const markers = new Set(moves.map(m=>`${m.r},${m.c}`));

  return (
    <div
      className="bg-emerald-700 rounded-2xl p-2 shadow-inner"
      style={{width: n*cellSize + 16, maxWidth: "100%", overflowX: "auto"}}
    >
      <div
        className="grid gap-1"
        style={{gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`}}
      >
        {board.map((row, r) => row.map((v, c) => {
          const isLast = lastMove && lastMove.r===r && lastMove.c===c;
          return (
            <div
              key={`${r}-${c}`}
              className={`relative select-none aspect-square rounded ${v===EMPTY? 'bg-emerald-600':'bg-emerald-600'} ${turn===humanColor? 'cursor-pointer':''}`}
              onClick={()=> onCellClick(r,c)}
              style={{ width: cellSize, height: cellSize }}
            >
              {/* grid lines */}
              <div className="absolute inset-0 rounded border border-emerald-800" />
              {/* valid move marker (only show on empty) */}
              {v===EMPTY && turn===humanColor && markers.has(`${r},${c}`) && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-neutral-200 opacity-80" />
                </div>
              )}
              {v!==EMPTY && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Disc color={v} highlight={isLast} />
                </div>
              )}
            </div>
          );
        }))}
      </div>
    </div>
  );
}

function Disc({color, highlight=false}){
  const base = color===BLACK ? "bg-neutral-900" : "bg-white";
  const ring = highlight ? (color===BLACK? "ring-2 ring-yellow-300" : "ring-2 ring-yellow-500") : "";
  return <div className={`w-8 h-8 rounded-full shadow-inner ${base} ${ring}`} />
}

function EndModal({black, white, humanColor, onReplay, onQuit}){
  const result = black>white ? '黒の勝ち' : white>black ? '白の勝ち' : '引き分け';
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <h3 className="text-xl font-bold">ゲーム終了</h3>
        <div className="text-sm text-neutral-700">
          <p className="mb-1">結果: <b>{result}</b></p>
          <p>黒: <b>{black}</b>　白: <b>{white}</b></p>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button onClick={onReplay} className="px-3 py-2 rounded-2xl bg-neutral-900 text-white text-sm shadow">再戦</button>
          <button onClick={onQuit} className="px-3 py-2 rounded-2xl bg-white border text-sm shadow">やめる</button>
        </div>
      </div>
    </div>
  );
}

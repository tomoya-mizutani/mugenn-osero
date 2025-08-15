import React from 'react';

interface EndModalProps {
  black: number;
  white: number;
  onReplay: () => void;
  onQuit: () => void;
}

export default function EndModal({ black, white, onReplay, onQuit }: EndModalProps) {
  const result = black > white ? '黒の勝ち' : white > black ? '白の勝ち' : '引き分け';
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

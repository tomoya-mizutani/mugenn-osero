# Infinite Othello

React と TypeScript で実装されたシンプルなオセロのモックです。角を取ると一定確率で盤面が拡張し、拡張するたびに確率が 0.75 倍になります。盤面の拡張幅は +2 / +4 / +6 のいずれかがランダムに選ばれます。

## 構成

- `src/utils/othello.ts`: 盤面操作や合法手判定などのロジックをまとめたユーティリティ。
- `src/components/Board.tsx`: 盤面表示用コンポーネント。
- `src/components/EndModal.tsx`: 対局終了時のモーダル。
- `src/components/InfiniteOthello.tsx`: ゲーム本体のコンポーネント。

## 開発のヒント

このリポジトリはモックのためビルド設定や依存関係が含まれていません。実際に動かすには Vite などでプロジェクトを初期化し、上記のソースを組み込んでください。

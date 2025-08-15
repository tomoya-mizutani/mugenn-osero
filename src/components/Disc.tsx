import React from 'react';
import { BLACK } from '../utils/othello';

interface DiscProps {
  color: number;
  highlight?: boolean;
}

export default function Disc({ color, highlight = false }: DiscProps) {
  const base = color === BLACK ? 'bg-neutral-900' : 'bg-white';
  const ring = highlight
    ? color === BLACK
      ? 'ring-2 ring-yellow-300'
      : 'ring-2 ring-yellow-500'
    : '';
  return <div className={`w-8 h-8 rounded-full shadow-inner ${base} ${ring}`} />;
}

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useShallow } from 'zustand/react/shallow';
import { BOARD } from './layout.js';
import { useClassroom } from '../store/classroom.js';

const W = 1280, H = 560;

function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of text.split('\n')) {
    const indent = para.match(/^ */)[0]; // keep code indentation
    let line = indent;
    for (const word of para.slice(indent.length).split(' ')) {
      const next = line.trim() ? `${line} ${word}` : line + word;
      if (ctx.measureText(next).width > maxWidth && line) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

// Draw the board: either the spotlighted student's code, or the problem.
function paint(ctx, { problem, spotName, pane, hasProfessor, joined }) {
  ctx.fillStyle = '#fbfbf8'; ctx.fillRect(0, 0, W, H);
  const spot = spotName && pane;
  ctx.fillStyle = spot ? '#d9480f' : '#1c4f9c';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(spot ? `Spotlight: ${spotName}` : 'Problem', 40, 70);
  if (joined) { ctx.fillStyle = '#999'; ctx.font = '22px system-ui, sans-serif'; ctx.fillText('Click the board to open it', W - 290, 60); }

  if (spot) {
    ctx.font = '36px ui-monospace, Menlo, Consolas, monospace'; ctx.fillStyle = '#222';
    const lines = pane.text.split('\n'), max = pane.output ? 8 : 10;
    lines.slice(0, max).forEach((l, i) => ctx.fillText(l.slice(0, 56), 40, 130 + i * 40));
    if (lines.length > max) ctx.fillText(`… ${lines.length - max} more lines (click to see all)`, 40, 130 + max * 40);
    if (pane.output) {
      ctx.fillStyle = pane.error ? '#b00020' : '#1b7f3a'; ctx.font = '32px ui-monospace, Menlo, Consolas, monospace';
      pane.output.trimEnd().split('\n').slice(-2).forEach((l, i) => ctx.fillText('> ' + l.slice(0, 60), 40, H - 70 + i * 38));
    }
  } else {
    ctx.fillStyle = '#222'; ctx.font = '36px ui-monospace, Menlo, Consolas, monospace'; // monospace so code lines up
    const text = problem || (hasProfessor ? 'Waiting for the professor to post a problem…' : 'No professor yet. You can still write code: press B.');
    wrapLines(ctx, text, W - 80).slice(0, 9).forEach((l, i) => ctx.fillText(l, 40, 140 + i * 48));
  }
}

export default function Whiteboard({ onClick }) {
  // Everything the board shows. useShallow: repaint only when one of these changes.
  const view = useClassroom(useShallow((s) => ({
    problem: s.board.problem,
    spotName: s.players[s.board.spotlight]?.name,
    pane: s.panes[s.board.spotlight],
    hasProfessor: Object.values(s.players).some((p) => p.role === 'professor'),
    joined: s.myId !== null,
  })));

  // Create the canvas and its texture once.
  const { ctx, texture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { ctx: canvas.getContext('2d'), texture };
  }, []);

  useEffect(() => {
    paint(ctx, view);
    texture.needsUpdate = true;
  }, [ctx, texture, view]);

  return (
    <group position={[BOARD.x, BOARD.y, BOARD.z]}>
      <mesh position-z={0.06}>
        <boxGeometry args={[BOARD.w + 0.4, BOARD.h + 0.16, 0.1]} />
        <meshLambertMaterial color="#7a7f8a" />
      </mesh>
      <mesh position-z={0.12} onClick={onClick && ((e) => { e.stopPropagation(); if (e.delta < 6) onClick(); })}>
        <planeGeometry args={[BOARD.w, BOARD.h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

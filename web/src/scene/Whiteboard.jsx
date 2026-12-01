import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { BOARD } from './layout.js';

// Draw text onto a 2D canvas, then use that canvas as the board's texture.
function paint(ctx, { title, lines }) {
  const { width: W, height: H } = ctx.canvas;
  ctx.fillStyle = '#fbfbf8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1c4f9c'; ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, 40, 70);
  ctx.fillStyle = '#222'; ctx.font = '40px system-ui, sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, 40, 140 + i * 48));
}

const WAITING = ['Waiting for the professor to post a problem…'];

export default function Whiteboard({ title = 'Problem', lines = WAITING }) {
  // useMemo: create the canvas and texture once, not on every render.
  const { ctx, texture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 560;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { ctx: canvas.getContext('2d'), texture };
  }, []);

  // Repaint only when the text changes.
  useEffect(() => {
    paint(ctx, { title, lines });
    texture.needsUpdate = true;
  }, [ctx, texture, title, lines]);

  return (
    <group position={[BOARD.x, BOARD.y, BOARD.z]}>
      <mesh position-z={0.06}>
        <boxGeometry args={[BOARD.w + 0.4, BOARD.h + 0.16, 0.1]} />
        <meshLambertMaterial color="#7a7f8a" />
      </mesh>
      <mesh position-z={0.12}>
        <planeGeometry args={[BOARD.w, BOARD.h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

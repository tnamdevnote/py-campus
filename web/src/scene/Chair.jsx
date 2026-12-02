import { useState } from 'react';

// One clickable chair. R3F gives meshes pointer events like DOM elements
// (onClick, onPointerOver), so there is no manual raycasting.
export default function Chair({ seat, onClick, taken = false }) {
  const [hovered, setHovered] = useState(false);
  const color = hovered && !taken ? '#5b8fe0' : '#8b929b'; // gray mesh chairs; taken ones don't light up

  const handlers = {
    onClick: (e) => { e.stopPropagation(); if (e.delta < 6) onClick?.(seat.index); }, // a drag isn't a click
    onPointerOver: (e) => { e.stopPropagation(); if (taken || !onClick) return; setHovered(true); document.body.style.cursor = 'pointer'; },
    onPointerOut: () => { setHovered(false); document.body.style.cursor = ''; },
  };

  return (
    <group position={[seat.x, 0, seat.z]} {...handlers}>
      <mesh position-y={0.48}>
        <boxGeometry args={[0.6, 0.08, 0.55]} />
        <meshLambertMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.8, 0.26]}>
        <boxGeometry args={[0.6, 0.6, 0.08]} />
        <meshLambertMaterial color={color} />
      </mesh>
      <mesh position-y={0.24}>
        <cylinderGeometry args={[0.03, 0.03, 0.46]} />
        <meshLambertMaterial color="#3a3d42" />
      </mesh>
    </group>
  );
}

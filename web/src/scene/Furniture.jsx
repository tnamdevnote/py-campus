import { PODIUM, SIDE_TABLE, TABLE } from './layout.js';

const TOP = '#d8ccb4';
const FRAME = '#6f747b';
const DARK = '#2b2d31';

function Box({ size, position, color }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// One training table: a light top on two gray T-legs. Positions inside a
// <group> are relative to the group, so each table only needs its own x and z.
export function Desk({ x, z }) {
  const { w, d, h } = TABLE;
  return (
    <group position={[x, 0, z]}>
      <Box size={[w, 0.05, d]} position={[0, h, 0]} color={TOP} />
      {[-1, 1].map((side) => (
        <group key={side} position-x={side * (w / 2 - 0.12)}>
          <Box size={[0.06, h - 0.03, 0.06]} position={[0, (h - 0.03) / 2, 0]} color={FRAME} />
          <Box size={[0.07, 0.05, d - 0.05]} position={[0, 0.03, 0]} color={FRAME} />
        </group>
      ))}
      <Box size={[w - 0.3, 0.3, 0.02]} position={[0, h - 0.2, -d / 2 + 0.05]} color={FRAME} />
    </group>
  );
}

// The teacher's stand: a dark lectern with a monitor on an arm.
export function ProfessorDesk() {
  const { x, z, w, h, d } = PODIUM;
  return (
    <group position={[x, 0, z]}>
      <Box size={[w, h, d]} position={[0, h / 2, 0]} color={DARK} />
      <Box size={[w + 0.1, 0.04, d + 0.1]} position={[0, h + 0.02, 0]} color="#8a8f96" />
      <Box size={[0.05, 0.45, 0.05]} position={[-w / 2 + 0.12, h + 0.25, -0.1]} color={FRAME} />
      <Box size={[0.55, 0.36, 0.04]} position={[-w / 2 + 0.2, h + 0.55, -0.08]} color="#111214" />
    </group>
  );
}

export function SideTable() {
  const { x, z, w, h, d } = SIDE_TABLE;
  return (
    <group position={[x, 0, z]}>
      <Box size={[w, 0.05, d]} position={[0, h, 0]} color="#e4e4e0" />
      {[-1, 1].map((side) => <Box key={side} size={[0.05, h, d - 0.1]} position={[side * (w / 2 - 0.05), h / 2, 0]} color={FRAME} />)}
    </group>
  );
}

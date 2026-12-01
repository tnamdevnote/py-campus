import { PROF_DESK } from './layout.js';

const WOOD = '#c8a26b';
const METAL = '#444444';
const LEGS = [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]];

function Box({ size, position, color }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// A student desk: a top and four legs. Positions inside a <group> are
// relative to the group, so each desk only needs its own x and z.
export function Desk({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <Box size={[1.6, 0.08, 0.9]} position={[0, 0.78, 0]} color={WOOD} />
      {LEGS.map(([lx, lz]) => <Box key={`${lx},${lz}`} size={[0.08, 0.76, 0.08]} position={[lx, 0.38, lz]} color={METAL} />)}
    </group>
  );
}

export function ProfessorDesk() {
  const { x, z, w, h, d } = PROF_DESK;
  return <Box size={[w, h, d]} position={[x, h / 2, z]} color="#5d4128" />;
}

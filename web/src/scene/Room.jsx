import { DOOR, ROOM, WINDOWS_Z } from './layout.js';

const WALL = '#ecebe6';
const ORANGE = '#d9884a';

function Plane({ size, position, rotationY = 0, color, basic = false }) {
  return (
    <mesh position={position} rotation-y={rotationY}>
      <planeGeometry args={size} />
      {basic ? <meshBasicMaterial color={color} /> : <meshLambertMaterial color={color} />}
    </mesh>
  );
}

// Floor, three walls (the back of the room is open toward the camera), the
// orange accent wall and high windows on the left, and the door at the front.
export default function Room() {
  const half = { w: ROOM.w / 2, d: ROOM.d / 2, h: ROOM.h / 2 };
  const left = -half.w + 0.01, front = -half.d + 0.01;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshLambertMaterial color="#4b4741" />
      </mesh>
      <Plane size={[ROOM.w, ROOM.h]} position={[0, half.h, -half.d]} color={WALL} />
      <Plane size={[ROOM.d, ROOM.h]} position={[-half.w, half.h, 0]} rotationY={Math.PI / 2} color={WALL} />
      <Plane size={[ROOM.d, ROOM.h]} position={[half.w, half.h, 0]} rotationY={-Math.PI / 2} color={WALL} />

      {/* Orange accent wall under the windows, from the front corner back. */}
      <Plane size={[ROOM.d * 0.75, 2.4]} position={[left, 1.2, -half.d + ROOM.d * 0.375]} rotationY={Math.PI / 2} color={ORANGE} />
      {WINDOWS_Z.map((z) => (
        <Plane key={z} size={[2.2, 0.9]} position={[left + 0.01, 2.95, z]} rotationY={Math.PI / 2} color="#bcd9ef" basic />
      ))}

      {/* Wooden door in the front-right corner. */}
      <Plane size={[DOOR.w + 0.12, DOOR.h + 0.08]} position={[DOOR.x, (DOOR.h + 0.08) / 2, front]} color="#5a4a3a" />
      <Plane size={[DOOR.w, DOOR.h]} position={[DOOR.x, DOOR.h / 2, front + 0.01]} color="#c08a3e" />
      <mesh position={[DOOR.x - DOOR.w / 2 + 0.15, 1.0, front + 0.04]}>
        <boxGeometry args={[0.18, 0.04, 0.05]} />
        <meshLambertMaterial color="#b8b8b8" />
      </mesh>
    </group>
  );
}

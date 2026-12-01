import { ROOM, WINDOWS_Z } from './layout.js';

function Wall({ width, position, rotationY }) {
  return (
    <mesh position={position} rotation-y={rotationY}>
      <planeGeometry args={[width, ROOM.h]} />
      <meshLambertMaterial color="#e8e2d4" />
    </mesh>
  );
}

// Floor, three walls (the front of the room is open toward the camera) and windows.
export default function Room() {
  const half = { w: ROOM.w / 2, d: ROOM.d / 2, h: ROOM.h / 2 };
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshLambertMaterial color="#9b7a52" />
      </mesh>
      <Wall width={ROOM.w} position={[0, half.h, -half.d]} rotationY={0} />
      <Wall width={ROOM.d} position={[-half.w, half.h, 0]} rotationY={Math.PI / 2} />
      <Wall width={ROOM.d} position={[half.w, half.h, 0]} rotationY={-Math.PI / 2} />
      {WINDOWS_Z.map((z) => (
        <mesh key={z} position={[half.w - 0.01, 2.3, z]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[2.6, 1.6]} />
          <meshBasicMaterial color="#9fd3ff" />
        </mesh>
      ))}
    </group>
  );
}

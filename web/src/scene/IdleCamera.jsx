import { useFrame } from '@react-three/fiber';

// Before you join: the camera drifts slowly side to side, looking at the board.
// useFrame runs every animation frame; changing the camera directly here
// (instead of through React state) keeps it fast.
export default function IdleCamera() {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    camera.position.set(Math.sin(t * 0.15) * 2, 7.2, 9.3);
    camera.lookAt(0, 0, 0.5);
  });
  return null;
}

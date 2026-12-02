import { useFrame } from '@react-three/fiber';

// Before you join: the camera drifts slowly side to side, looking at the board.
// useFrame runs every animation frame; changing the camera directly here
// (instead of through React state) keeps it fast.
export default function IdleCamera() {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    camera.position.set(Math.sin(t * 0.15) * 2.5, 4.6, 8.8);
    camera.lookAt(0, 1.4, -3.5);
  });
  return null;
}

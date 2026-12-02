import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { CAMERA_DEFAULT, orbitPosition } from './cameraRig.js';

const center = new Vector3(0, 0.5, 0), spot = new Vector3();

// Before you join: the camera drifts slowly side to side at the default
// angle. useFrame runs every animation frame; changing the camera directly
// here (instead of through React state) keeps it fast.
export default function IdleCamera() {
  useFrame(({ camera, clock }) => {
    orbitPosition(center, spot);
    camera.position.copy(spot);
    camera.position.x += Math.sin(clock.elapsedTime * 0.15) * 2;
    camera.lookAt(center);
  });
  return null;
}

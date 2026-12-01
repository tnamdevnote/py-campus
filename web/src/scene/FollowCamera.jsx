import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { ROOM } from './layout.js';
import { avatarGroups } from './movement.js';
import { useClassroom } from '../store/classroom.js';

const LOOK_Y = 2.2; // how high the camera aims: high enough to keep the whole board in view
const CAM_Y = 3.8;  // how high the camera sits
const goal = new Vector3(), lookGoal = new Vector3(), look = new Vector3(0, 1.5, -4), away = new Vector3();

// After joining: the camera sits behind me, facing the whiteboard, and eases
// after me. Clicking someone zooms in on them until Escape or an arrow key.
export default function FollowCamera() {
  useFrame(({ camera }, delta) => {
    const { myId, zoomId } = useClassroom.getState();
    const zoomed = zoomId && avatarGroups.get(zoomId);
    const me = avatarGroups.get(myId);
    if (zoomed) {
      const p = zoomed.position;
      away.set(camera.position.x - p.x, 0, camera.position.z - p.z);
      if (away.lengthSq() < 0.01) away.set(0, 0, 1);
      away.normalize().multiplyScalar(3);           // 3 m from them, on my side
      goal.set(p.x + away.x, 2, p.z + away.z);
      lookGoal.set(p.x, 1.25, p.z);
    } else if (me) {
      const { x, z } = me.position;
      goal.set(x * 0.6, CAM_Y, Math.min(z + 6.5, ROOM.d / 2 - 0.3));
      lookGoal.set(x * 0.5, LOOK_Y, z - 4);
    } else return;
    const ease = 1 - Math.exp(-4 * Math.min(delta, 0.05));
    camera.position.lerp(goal, ease);
    look.lerp(lookGoal, ease);
    camera.lookAt(look);
  });
  return null;
}

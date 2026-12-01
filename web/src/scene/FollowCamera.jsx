import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { ROOM } from './layout.js';
import { avatarGroups } from './movement.js';
import { useClassroom } from '../store/classroom.js';

const goal = new Vector3(), lookGoal = new Vector3(), look = new Vector3(0, 1.5, -4);

// After joining: the camera sits behind me, facing the whiteboard, and eases after me.
export default function FollowCamera() {
  useFrame(({ camera }, delta) => {
    const me = avatarGroups.get(useClassroom.getState().myId);
    if (!me) return;
    const { x, z } = me.position;
    goal.set(x * 0.6, 4.6, Math.min(z + 6.5, ROOM.d / 2 - 0.3));
    lookGoal.set(x * 0.5, 1.4, z - 4);
    const ease = 1 - Math.exp(-4 * Math.min(delta, 0.05));
    camera.position.lerp(goal, ease);
    look.lerp(lookGoal, ease);
    camera.lookAt(look);
  });
  return null;
}

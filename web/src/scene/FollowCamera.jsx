import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { avatarGroups } from './movement.js';
import { dragCamera, orbitPosition, resetCamera, zoomCamera } from './cameraRig.js';
import { isTyping } from '../ui/keys.js';
import { useClassroom } from '../store/classroom.js';

// The point the camera circles around: the middle of the room, nudged toward me.
const FOCUS = { y: 0.5, z: 0 };
const goal = new Vector3(), lookGoal = new Vector3(), look = new Vector3(0, 0.5, 0), away = new Vector3();

// Drag with the mouse to turn and tilt the view, scroll to move closer or
// further, and press C to put the camera back.
function useMouseOrbit() {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    let last = null;
    const down = (e) => { last = { x: e.clientX, y: e.clientY }; };
    const move = (e) => {
      if (!last || !(e.buttons & 1)) { last = null; return; }
      dragCamera(e.clientX - last.x, e.clientY - last.y);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => { last = null; };
    const wheel = (e) => { e.preventDefault(); zoomCamera(e.deltaY); };
    const key = (e) => { if ((e.key === 'c' || e.key === 'C') && !isTyping()) resetCamera(); };
    canvas.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    addEventListener('keydown', key);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      canvas.removeEventListener('wheel', wheel);
      removeEventListener('keydown', key);
    };
  }, [canvas]);
}

// After joining: the camera circles the room from the back (cameraRig.js
// holds the angle) and slides sideways after me. Clicking someone zooms in on
// them until Escape or an arrow key.
export default function FollowCamera() {
  useMouseOrbit();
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
      lookGoal.set(me.position.x * 0.3, FOCUS.y, FOCUS.z);
      orbitPosition(lookGoal, goal);
    } else return;
    const ease = 1 - Math.exp(-6 * Math.min(delta, 0.05));
    camera.position.lerp(goal, ease);
    look.lerp(lookGoal, ease);
    camera.lookAt(look);
  });
  return null;
}

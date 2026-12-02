import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SEATS, SPAWN } from './layout.js';
import { collide, myTarget } from './movement.js';
import { useClassroom } from '../store/classroom.js';

const SPEED = 4.5;        // meters per second
const SEND_EVERY = 0.1;   // seconds between "move" messages while walking

import { isTyping } from '../ui/keys.js';

// Arrow keys walk, Space jumps. Renders nothing; it only listens and moves myTarget.
export default function PlayerControls() {
  const keys = useRef(new Set());
  const sendState = useRef({ last: 0, dirty: false, standing: false });

  // On joining: appear at the door and stay there. A small random offset
  // keeps people who join together from standing inside each other.
  useEffect(() => {
    Object.assign(myTarget, { x: SPAWN.x + (Math.random() - 0.5) * 0.6, z: SPAWN.z + Math.random() * 0.6, ry: SPAWN.ry });
    useClassroom.getState().send('move', { position: { ...myTarget } });
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (isTyping() || useClassroom.getState().boardOpen) return;
      if (e.key.startsWith('Arrow')) { e.preventDefault(); keys.current.add(e.key); useClassroom.getState().setZoom(null); }
      if (e.key === ' ') { e.preventDefault(); useClassroom.getState().jump(); }
    };
    const up = (e) => keys.current.delete(e.key);
    const blur = () => keys.current.clear();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', blur);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); };
  }, []);

  useFrame(({ clock }, delta) => {
    const { players, myId, send } = useClassroom.getState();
    const me = players[myId];
    if (!me) return;
    const k = keys.current, st = sendState.current, t = clock.elapsedTime;
    const dx = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
    const dz = (k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0);

    if (me.seat != null) {
      // Seated: an arrow key stands you up next to the chair. The server
      // treats any move as standing up, then answers with seat_changed.
      if ((dx || dz) && !st.standing) {
        const s = SEATS[me.seat];
        Object.assign(myTarget, { x: s.x + 1, z: s.z + 0.2, ry: 0 });
        send('move', { position: { ...myTarget } });
        st.standing = true;
      }
      return;
    }
    st.standing = false;

    if (dx || dz) {
      const len = Math.hypot(dx, dz), step = SPEED * Math.min(delta, 0.05);
      const [x, z] = collide(myTarget.x + (dx / len) * step, myTarget.z + (dz / len) * step);
      Object.assign(myTarget, { x, z, ry: Math.atan2(dx, dz) });
      st.dirty = true;
    } else {
      // Landing on a table (or someone's move pushing me into one) slides me off it.
      const [x, z] = collide(myTarget.x, myTarget.z);
      if (x !== myTarget.x || z !== myTarget.z) { Object.assign(myTarget, { x, z }); st.dirty = true; }
    }
    if (st.dirty && t - st.last > SEND_EVERY) {
      send('move', { position: { ...myTarget } });
      st.last = t; st.dirty = false;
    }
  });

  return null;
}

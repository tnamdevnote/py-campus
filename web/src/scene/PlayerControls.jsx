import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AISLE_X, BACK_Z, SEATS, SPAWN } from './layout.js';
import { collide, myTarget } from './movement.js';
import { useClassroom } from '../store/classroom.js';

const SPEED = 4.5;        // meters per second
const SEND_EVERY = 0.1;   // seconds between "move" messages while walking

import { isTyping } from '../ui/keys.js';

// Arrow keys walk, Space jumps. Renders nothing; it only listens and moves myTarget.
export default function PlayerControls() {
  const keys = useRef(new Set());
  const sendState = useRef({ last: 0, dirty: false, standing: false });

  // On joining: appear at the door, then walk down the right aisle to a
  // random spot behind the back row. Each point is a "waypoint".
  const walkIn = useRef([]);
  useEffect(() => {
    Object.assign(myTarget, SPAWN);
    walkIn.current = [{ x: AISLE_X, z: BACK_Z }, { x: -3 + Math.random() * 6, z: BACK_Z + (Math.random() - 0.5) * 0.6 }];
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

    if (me.seat != null || dx || dz) walkIn.current = []; // sitting or an arrow key ends the walk-in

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

    let [mx, mz] = [dx, dz];
    const next = walkIn.current[0];
    if (!mx && !mz && next) {
      [mx, mz] = [next.x - myTarget.x, next.z - myTarget.z];
      if (Math.hypot(mx, mz) < 0.1) { walkIn.current.shift(); mx = mz = 0; st.dirty = true; }
    }
    if (mx || mz) {
      const len = Math.hypot(mx, mz), step = Math.min(SPEED * Math.min(delta, 0.05), len);
      const [x, z] = collide(myTarget.x + (mx / len) * step, myTarget.z + (mz / len) * step);
      Object.assign(myTarget, { x, z, ry: Math.atan2(mx, mz) });
      st.dirty = true;
    }
    if (st.dirty && t - st.last > SEND_EVERY) {
      send('move', { position: { ...myTarget } });
      st.last = t; st.dirty = false;
    }
  });

  return null;
}

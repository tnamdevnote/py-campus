import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { makeBevo, setHandRaised, updateBevo } from './bevo.js';
import { SEATS } from './layout.js';
import { avatarGroups, myHop, myTarget } from './movement.js';
import { useClassroom } from '../store/classroom.js';

const JUMP_TIME = 0.75, JUMP_HEIGHT = 1.5; // high and long enough to clear a table
const BUBBLE_MS = 5000;

// The latest chat line from this person, shown for 5 seconds.
function useBubble(id) {
  const latest = useClassroom((s) => s.bubbles[id]);
  const [text, setText] = useState(null);
  useEffect(() => {
    if (!latest) return;
    setText(latest.text);
    const timer = setTimeout(() => setText(null), BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [latest]);
  return text;
}

// One Bevo. The React part only re-renders when name, role, look, hand or seat
// change. Walking is done in useFrame, reading the latest position straight
// from the store with getState(), so moving doesn't re-render anything.
export default function Avatar({ id }) {
  const isMe = useClassroom((s) => s.myId === id);
  const name = useClassroom((s) => s.players[id]?.name);
  const role = useClassroom((s) => s.players[id]?.role);
  const look = useClassroom((s) => s.players[id]?.avatar.index ?? 0);
  const hand = useClassroom((s) => !!s.players[id]?.hand);
  const jumps = useClassroom((s) => s.jumps[id] ?? 0);
  const bubble = useBubble(id);
  const setZoom = useClassroom((s) => s.setZoom);

  // bevo.js builds plain three.js objects; <primitive> puts them in the scene.
  const av = useMemo(() => makeBevo(look, { professor: role === 'professor' }), [look, role]);
  const group = useRef();
  const anim = useRef({ bob: 0, jumpAt: 0, placed: false });

  useEffect(() => { setHandRaised(av, hand); }, [av, hand]);
  useEffect(() => { if (jumps) anim.current.jumpAt = -1; }, [jumps]); // -1 = "start a jump next frame"
  useEffect(() => {
    avatarGroups.set(id, group.current);
    return () => avatarGroups.delete(id);
  }, [id]);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    const p = useClassroom.getState().players[id];
    if (!g || !p) return;
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime, a = anim.current;
    const seated = p.seat != null;

    // Where should this avatar be?
    const seat = seated ? SEATS[p.seat] : null;
    const target = seat ? { x: seat.x, z: seat.z, ry: Math.PI }
      : isMe ? myTarget
      : { x: p.position.x, z: p.position.z, ry: p.position.ry };

    // Glide toward it. I move instantly; others are smoothed between updates.
    if (!a.placed) { g.position.set(target.x, 0, target.z); g.rotation.y = target.ry; a.placed = true; }
    const k = isMe ? 1 : 1 - Math.exp(-12 * dt);
    const moving = Math.hypot(target.x - g.position.x, target.z - g.position.z) > 0.01;
    g.position.x += (target.x - g.position.x) * k;
    g.position.z += (target.z - g.position.z) * k;
    let turn = target.ry - g.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // the short way around
    g.rotation.y += turn * (1 - Math.exp(-14 * dt));

    // Hop, then the walking/sitting pose from bevo.js.
    if (a.jumpAt === -1) a.jumpAt = t;
    let hop = 0;
    if (a.jumpAt) {
      const f = (t - a.jumpAt) / JUMP_TIME;
      if (f >= 1) a.jumpAt = 0; else hop = Math.sin(f * Math.PI) * JUMP_HEIGHT;
    }
    g.position.y = hop;
    if (isMe) myHop.height = hop;
    a.bob = moving && !seated ? a.bob + dt * 12 : a.bob * 0.85;
    updateBevo(av, { dt, t, moving: moving && !seated, seated, bob: a.bob });
  });

  return (
    <group ref={group}>
      <primitive object={av.root} onClick={(e) => { e.stopPropagation(); if (e.delta < 6) setZoom(id); }} />
      <Html position={[0, 1.85, 0]} center={false} className="tag-anchor" zIndexRange={[10, 0]}>
        <div className="tag">
          {bubble && <div className="bubble">{bubble}</div>}
          {hand && <div className="hand">✋</div>}
          <div className={`name${isMe ? ' me' : ''}`} onClick={() => setZoom(id)}>
            {name}{role === 'professor' && <span className="prof">Prof.</span>}
          </div>
        </div>
      </Html>
    </group>
  );
}

// Things the 3D scene shares every frame, kept OUTSIDE React state on purpose.
// Changing React state 60 times a second would re-render components 60 times
// a second; mutating these plain objects inside useFrame costs nothing.

import { ROOM, SOLIDS, SPAWN } from './layout.js';

// Where I want to be. The keyboard changes it; my avatar walks to it.
export const myTarget = { ...SPAWN };

// How high my avatar is off the floor right now (Avatar.jsx updates it while jumping).
export const myHop = { height: 0 };
const CLEARS_TABLES = 0.7; // high enough to pass over a 0.76 m table, feet tucked

// id -> THREE.Group of each avatar, so the camera can follow one.
export const avatarGroups = new Map();

// Keep a point inside the walls and out of the furniture. While I'm high
// enough in a jump, I pass over anything marked jumpable (the tables).
export function collide(x, z) {
  x = Math.max(-ROOM.w / 2 + 0.5, Math.min(ROOM.w / 2 - 0.5, x));
  z = Math.max(-ROOM.d / 2 + 0.4, Math.min(ROOM.d / 2 - 0.5, z));
  for (const b of SOLIDS) {
    if (b.jumpable && myHop.height > CLEARS_TABLES) continue;
    const dx = x - b.x, dz = z - b.z;
    const px = b.hw + 0.3 - Math.abs(dx), pz = b.hd + 0.3 - Math.abs(dz);
    if (px > 0 && pz > 0) {
      if (px < pz) x += Math.sign(dx || 1) * px;
      else z += Math.sign(dz || 1) * pz;
    }
  }
  return [x, z];
}

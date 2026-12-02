// Things the 3D scene shares every frame, kept OUTSIDE React state on purpose.
// Changing React state 60 times a second would re-render components 60 times
// a second; mutating these plain objects inside useFrame costs nothing.

import { ROOM, SOLIDS, SPAWN_Z } from './layout.js';

// Where I want to be. The keyboard changes it; my avatar walks to it.
export const myTarget = { x: 0, z: SPAWN_Z, ry: Math.PI };

// id -> THREE.Group of each avatar, so the camera can follow one.
export const avatarGroups = new Map();

// Keep a point inside the walls and out of the desks.
export function collide(x, z) {
  x = Math.max(-ROOM.w / 2 + 0.5, Math.min(ROOM.w / 2 - 0.5, x));
  z = Math.max(-ROOM.d / 2 + 1, Math.min(ROOM.d / 2 - 0.5, z));
  for (const b of SOLIDS) {
    const dx = x - b.x, dz = z - b.z;
    const px = b.hw + 0.3 - Math.abs(dx), pz = b.hd + 0.3 - Math.abs(dz);
    if (px > 0 && pz > 0) {
      if (px < pz) x += Math.sign(dx || 1) * px;
      else z += Math.sign(dz || 1) * pz;
    }
  }
  return [x, z];
}

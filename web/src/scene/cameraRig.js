// The camera's angle, kept outside React state like movement.js: dragging
// changes it many times a second, and useFrame reads it every frame.
//
// The camera "orbits" a point in the middle of the room, like a satellite:
//   yaw      turns it left or right around the room (0 = straight from the back)
//   pitch    tilts it: how far it looks down (10° is nearly level, 70° is almost overhead)
//   distance how far it is from that point (smaller = closer)

const deg = Math.PI / 180;

export const CAMERA_DEFAULT = { yaw: 0, pitch: 24 * deg, distance: 10.5 };
export const LIMITS = { yaw: 70 * deg, pitchMin: 8 * deg, pitchMax: 70 * deg, distanceMin: 4, distanceMax: 16 };

export const cameraRig = { ...CAMERA_DEFAULT };

export const resetCamera = () => Object.assign(cameraRig, CAMERA_DEFAULT);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Mouse drag: sideways turns, up/down tilts.
export function dragCamera(dxPixels, dyPixels) {
  cameraRig.yaw = clamp(cameraRig.yaw - dxPixels * 0.005, -LIMITS.yaw, LIMITS.yaw);
  cameraRig.pitch = clamp(cameraRig.pitch + dyPixels * 0.005, LIMITS.pitchMin, LIMITS.pitchMax);
}

// Mouse wheel: closer or further.
export function zoomCamera(wheelDelta) {
  cameraRig.distance = clamp(cameraRig.distance * Math.exp(wheelDelta * 0.001), LIMITS.distanceMin, LIMITS.distanceMax);
}

// Where the camera sits for a given point to look at.
export function orbitPosition(target, out) {
  const { yaw, pitch, distance } = cameraRig;
  const flat = Math.cos(pitch) * distance;
  return out.set(target.x + Math.sin(yaw) * flat, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * flat);
}

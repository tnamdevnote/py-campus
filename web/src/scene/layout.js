// Where everything in the classroom sits, in meters, copied from a photo of
// the real room. x runs left to right, z runs from the screen wall (front,
// -ROOM.d/2) to the back.
// The seat list must match default_seats() in server/pycampus/domain/room.py,
// because the server refers to seats by their index.

export const ROOM = { w: 11, d: 13, h: 3.6 };
const FRONT = -ROOM.d / 2;

// The projector screen in the middle of the front wall.
export const BOARD = { x: 0, y: 1.95, z: FRONT, w: 5.6, h: 2.45 };

// The teacher's stand: a lectern left of the screen, with a monitor on an arm.
// It sits 1.9 m out from the wall so the professor can stand behind it.
export const PODIUM = { x: -3.7, z: FRONT + 1.9, w: 1.2, h: 1.0, d: 0.7 };
// A small table right of the screen, and the door in the front-right corner.
export const SIDE_TABLE = { x: 3.2, z: FRONT + 0.45, w: 1.4, h: 0.78, d: 0.6 };
export const DOOR = { x: 4.55, w: 1.0, h: 2.2 };

// High windows on the left wall, above the orange accent wall.
export const WINDOWS_Z = [-4.6, -2.2, 0.2, 2.6];

// Three rows of training tables, four tables per row, two chairs per table.
export const TABLE = { w: 1.9, d: 0.6, h: 0.76 };
const ROWS_Z = [-2.6, 0.0, 2.6];
const TABLES_X = [-2.85, -0.95, 0.95, 2.85];
const CHAIR_DX = [-0.47, 0.47];
const CHAIR_DZ = 0.6; // chairs sit behind their table, facing the screen

const round2 = (n) => Math.round(n * 100) / 100; // same rounding as the server

export const DESKS = ROWS_Z.flatMap((z) => TABLES_X.map((x) => ({ x, z })));

// 24 seats: front row left to right (0-7), then the middle row (8-15), then the back row (16-23).
export const SEATS = DESKS
  .flatMap((d) => CHAIR_DX.map((dx) => ({ x: round2(d.x + dx), z: round2(d.z + CHAIR_DZ) })))
  .map((s, index) => ({ index, ...s }));

// Boxes you can't walk through. Each row of tables is one long box.
const rowHalfWidth = (TABLES_X.at(-1) - TABLES_X[0] + TABLE.w) / 2;
export const SOLIDS = [
  { x: PODIUM.x, z: PODIUM.z, hw: PODIUM.w / 2, hd: PODIUM.d / 2 },
  { x: SIDE_TABLE.x, z: SIDE_TABLE.z, hw: SIDE_TABLE.w / 2, hd: SIDE_TABLE.d / 2 },
  // Tables are low enough to jump over (see collide in movement.js).
  ...ROWS_Z.map((z) => ({ x: 0, z, hw: rowHalfWidth, hd: TABLE.d / 2, jumpable: true })),
];

// Everyone enters through the door and waits just inside it.
// Must match Room.SPAWN on the server.
export const SPAWN = { x: DOOR.x, z: FRONT + 1.1, ry: 0 };

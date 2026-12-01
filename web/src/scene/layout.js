// Where everything in the classroom sits, in meters.
// x runs left to right, z runs from the whiteboard (-9) to the back wall (+9).
// The seat list must match default_seats() in server/pycampus/domain/room.py,
// because the server refers to seats by their index.

export const ROOM = { w: 20, d: 18, h: 4.2 };

export const BOARD = { x: 0, y: 2.25, z: -ROOM.d / 2, w: 9, h: 3.94 };
export const PROF_DESK = { x: 0, z: -6.2, w: 3, h: 0.9, d: 1.1 };
export const WINDOWS_Z = [-4, 1, 6];

const ROWS_Z = [-3.6, -1.4, 0.8, 3.0];
const COLS_X = [-6.4, -3.2, 0, 3.2, 6.4];

// 20 desks; each chair sits 0.95 m behind its desk, facing the board.
export const DESKS = ROWS_Z.flatMap((z) => COLS_X.map((x) => ({ x, z })));
export const SEATS = DESKS.map((d, index) => ({ index, x: d.x, z: d.z + 0.95 }));

// Boxes you can't walk through (used for movement in a later step).
export const SOLIDS = [
  { x: PROF_DESK.x, z: PROF_DESK.z, hw: PROF_DESK.w / 2, hd: PROF_DESK.d / 2 },
  ...DESKS.map((d) => ({ x: d.x, z: d.z, hw: 0.8, hd: 0.45 })),
];

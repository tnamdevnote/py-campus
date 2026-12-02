// How each message from the Python server changes the client's state.
//
// One pure function per message type: (state, message) -> the fields that change.
// "Pure" means no network, no DOM, no timers, so they are easy to test
// (see handlers.test.js). It's the mirror image of the server's Dispatcher:
// there, one class per message the browser sends; here, one function per
// message the server sends.

import { SEATS } from '../scene/layout.js';

export const MAX_LOG = 40;

const ERRORS = {
  professor_taken: 'Someone else is already the professor.',
  room_full: 'The classroom is full (25 people). Try again soon.',
  seat_taken: 'That seat is taken.',
  invalid_name: 'Pick a nickname with 1 to 16 characters.',
};

export function errorText({ code, message }) {
  if (ERRORS[code]) return ERRORS[code];
  return message ? message[0].toUpperCase() + message.slice(1) + '.' : 'Something went wrong.';
}

const byId = (players) => Object.fromEntries(players.map((p) => [p.id, p]));
const addLog = (log, ...entries) => [...log, ...entries].slice(-MAX_LOG);
const sys = (text) => ({ kind: 'sys', text });
const nameOf = (state, id) => state.players[id]?.name ?? 'Someone';

// Replace one player with an updated copy (never change the old object:
// React and Zustand notice changes by comparing object references).
const updatePlayer = (state, id, change) => {
  const p = state.players[id];
  if (!p) return {};
  return { players: { ...state.players, [id]: { ...p, ...change(p) } } };
};

export const handlers = {
  lobby: (s, m) => ({
    lobby: { playerCount: m.player_count, professorTaken: m.professor_taken, full: m.full },
  }),

  welcome: (s, m) => {
    const players = byId(m.room.players);
    const me = players[m.you];
    const panes = Object.fromEntries(Object.entries(m.room.panes).map(([id, p]) => [id, { text: p.code, output: p.output, error: !!p.error }]));
    const history = m.room.chat.map((c) => ({ kind: 'chat', playerId: c.player_id, name: players[c.player_id]?.name ?? 'Someone', text: c.text }));
    return {
      myId: m.you,
      joining: false,
      joinError: null,
      players,
      panes,
      board: { problem: m.room.whiteboard.content.code ?? '', spotlight: m.room.whiteboard.spotlight },
      log: addLog([], ...history, sys(`You joined as ${me.role}.`)),
    };
  },

  player_joined: (s, m) => ({
    players: { ...s.players, [m.player.id]: m.player },
    log: addLog(s.log, sys(`${m.player.name} is here${m.player.role === 'professor' ? ' (professor)' : ''}`)),
  }),

  player_left: (s, m) => {
    const gone = s.players[m.player_id];
    if (!gone) return {};
    const { [m.player_id]: _, ...players } = s.players;
    const { [m.player_id]: __, ...panes } = s.panes;
    const left = gone.role === 'professor' ? `${gone.name} (professor) left. Anyone can now join as professor.` : `${gone.name} left`;
    return {
      players,
      panes,
      board: s.board.spotlight === m.player_id ? { ...s.board, spotlight: null } : s.board,
      log: addLog(s.log, sys(left)),
    };
  },

  player_moved: (s, m) => updatePlayer(s, m.player_id, () => ({ position: m.position })),

  player_jumped: (s, m) => ({ jumps: { ...s.jumps, [m.player_id]: (s.jumps[m.player_id] ?? 0) + 1 } }),

  seat_changed: (s, m) => updatePlayer(s, m.player_id, (p) => {
    if (m.seat == null) return { seat: null };
    const seat = SEATS[m.seat];
    return { seat: m.seat, position: { ...p.position, x: seat.x, z: seat.z, ry: Math.PI } };
  }),

  hand_changed: (s, m) => updatePlayer(s, m.player_id, () => ({ hand: m.up })),

  chat_posted: (s, m) => ({
    log: addLog(s.log, { kind: 'chat', playerId: m.player_id, name: nameOf(s, m.player_id), text: m.text }),
    bubbles: { ...s.bubbles, [m.player_id]: { text: m.text, at: m.sent_at } },
  }),

  code_changed: (s, m) => ({
    panes: { ...s.panes, [m.player_id]: { text: m.code, output: m.output, error: m.error } },
  }),

  board_changed: (s, m) => ({ board: { ...s.board, problem: m.content.code ?? '' } }),

  spotlight_changed: (s, m) => ({ board: { ...s.board, spotlight: m.student_id } }),

  error: (s, m) => (s.myId ? { notice: { text: errorText(m), id: (s.notice?.id ?? 0) + 1 } } : { joining: false, joinError: errorText(m) }),
};

export function applyMessage(state, message) {
  const handle = handlers[message?.type];
  return handle ? handle(state, message) : {};
}

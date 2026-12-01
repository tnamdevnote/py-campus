// The classroom store: everything the server has told us, plus actions that
// send requests. Components read from it with a selector, for example
//   const me = useClassroom((s) => s.players[s.myId]);
// and re-render only when what they selected changes.

import { create } from 'zustand';
import { applyMessage } from './handlers.js';

const MAX_PLAYERS = 10;

function socketUrl() {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/ws`; // in dev, Vite forwards this to uvicorn
}

export const initialState = {
  status: 'connecting',   // 'connecting' | 'open' | 'closed'
  lobby: { playerCount: 0, professorTaken: false, full: false },
  myId: null,             // set by "welcome"; null means still on the join screen
  joining: false,
  joinError: null,
  players: {},            // id -> { id, name, role, avatar, position, seat, hand }
  panes: {},              // id -> { text, output, error }
  board: { problem: '', spotlight: null },
  log: [],                // { kind: 'chat' | 'sys', ... }
  bubbles: {},            // id -> { text, at }
  jumps: {},              // id -> how many times they've jumped (a change means "jump now")
  notice: null,           // { text, id }
};

let socket = null; // kept outside the state: it isn't data to draw

export const useClassroom = create((set, get) => ({
  ...initialState,
  maxPlayers: MAX_PLAYERS,

  connect() {
    if (socket && socket.readyState <= WebSocket.OPEN) return; // already connecting or open
    socket = new WebSocket(socketUrl());
    set({ status: 'connecting' });
    socket.onopen = () => set({ status: 'open' });
    socket.onclose = () => set({ status: 'closed' });
    socket.onmessage = (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      set((state) => applyMessage(state, message));
    };
  },

  send(type, body = {}) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, ...body }));
  },

  // Jump: show it here right away, and tell everyone else.
  jump() {
    const { myId, players, jumps, send } = get();
    if (!myId || players[myId]?.seat != null) return;
    set({ jumps: { ...jumps, [myId]: (jumps[myId] ?? 0) + 1 } });
    send('jump');
  },

  join(name, role) {
    const { joining, myId, send } = get();
    if (joining || myId) return;
    set({ joining: true, joinError: null });
    send('join', { name: name.trim().slice(0, 16) || 'Guest', role });
  },
}));

// Handy derived values. Each takes the whole state and returns one thing.
export const selectMe = (s) => s.players[s.myId];
export const selectProfessor = (s) => Object.values(s.players).find((p) => p.role === 'professor') ?? null;

// The classroom store: everything the server has told us, plus actions that
// send requests. Components read from it with a selector, for example
//   const me = useClassroom((s) => s.players[s.myId]);
// and re-render only when what they selected changes.

import { create } from 'zustand';
import { applyMessage } from './handlers.js';

const MAX_PLAYERS = 25; // 24 chairs + the professor, same as the server
const STARTER = '# Write your Python here\nprint("Hello, class!")\n';
const CODE_SEND_DELAY = 120; // ms: send code after a short pause in typing, not on every key

function socketUrl() {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/ws`; // in dev, Vite forwards this to uvicorn
}

export const initialState = {
  status: 'connecting',   // 'connecting' | 'open' | 'closed'
  closeCode: null,        // why the server closed the connection, if it said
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
  zoomId: null,           // whose avatar the camera is zoomed in on (null = behind me)
  boardOpen: false,       // the whiteboard popup
  activeTab: 'problem',   // 'problem' or a student's id
};

let socket = null; // kept outside the state: it isn't data to draw
let codeTimer = 0;

export const useClassroom = create((set, get) => ({
  ...initialState,
  maxPlayers: MAX_PLAYERS,

  connect() {
    if (socket && socket.readyState <= WebSocket.OPEN) return; // already connecting or open
    socket = new WebSocket(socketUrl());
    set({ status: 'connecting' });
    socket.onopen = () => set({ status: 'open' });
    socket.onclose = (e) => set({ status: 'closed', closeCode: e.code });
    socket.onmessage = (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      set((state) => applyMessage(state, message));
    };
  },

  send(type, body = {}) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, ...body }));
  },

  // A short message at the top of the screen.
  notify(text) {
    set((s) => ({ notice: { text, id: (s.notice?.id ?? 0) + 1 } }));
  },

  // Ask to sit. A quick check here gives instant feedback; the server
  // still decides (two people can click the same chair at the same time).
  sit(index) {
    const { players, myId, send, notify } = get();
    const me = players[myId];
    if (!me) return;
    if (me.role === 'professor') return notify('Only students can sit.');
    if (Object.values(players).some((p) => p.seat === index && p.id !== myId)) return notify('That seat is taken.');
    send('sit', { seat_index: index });
  },

  raiseHand(up) {
    get().send('raise_hand', { up });
  },

  // The server sends chat back to everyone (me too), so it appears when it returns.
  chat(text) {
    const clean = text.trim().slice(0, 200);
    if (clean) get().send('chat', { text: clean });
  },

  // ---- whiteboard and code ----

  // A student starts with a small program, and everyone gets to see it.
  initMyPane() {
    const { myId, players, send } = get();
    if (players[myId]?.role !== 'student') return;
    set((s) => ({ panes: { ...s.panes, [myId]: { text: STARTER, output: '', error: false } } }));
    send('code', { code: STARTER, output: '', error: false });
  },

  openBoard(tab) {
    const { myId, players } = get();
    const fallback = players[myId]?.role === 'student' ? myId : 'problem';
    set({ boardOpen: true, activeTab: tab ?? fallback, zoomId: null });
  },
  closeBoard() { set({ boardOpen: false }); },
  setTab(tab) { set({ activeTab: tab }); },

  editMyCode(text) {
    const { myId, panes } = get();
    const pane = { ...(panes[myId] ?? { output: '', error: false }), text: text.slice(0, 10_000) };
    set({ panes: { ...panes, [myId]: pane } });
    clearTimeout(codeTimer);
    codeTimer = setTimeout(() => get().send('code', { code: pane.text, output: pane.output, error: pane.error }), CODE_SEND_DELAY);
  },

  setMyOutput(output, error) {
    const { myId, panes, send } = get();
    const pane = { ...panes[myId], output, error };
    set({ panes: { ...panes, [myId]: pane } });
    clearTimeout(codeTimer);
    send('code', { code: pane.text, output, error });
  },

  postProblem(text) {
    get().send('board', { content: { kind: 'code', code: text.slice(0, 2000), output: '' } });
  },

  spotlight(studentId) {
    get().send('spotlight', { student_id: studentId });
  },

  setZoom(id) {
    set({ zoomId: id });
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

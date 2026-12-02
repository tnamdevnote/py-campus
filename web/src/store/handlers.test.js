import { describe, expect, it } from 'vitest';
import { applyMessage } from './handlers.js';
import { initialState } from './classroom.js';

const ana = { id: 'ana', name: 'Ana', role: 'student', avatar: { variant: 'zen', index: 12 }, position: { x: 0, y: 0, z: 7, ry: 3.14 }, seat: null, hand: false };
const prof = { ...ana, id: 'prof', name: 'Prof', role: 'professor', avatar: { variant: 'texas', index: 0 } };

function reduce(state, ...messages) {
  return messages.reduce((s, m) => ({ ...s, ...applyMessage(s, m) }), state);
}

const welcome = {
  type: 'welcome',
  you: 'ana',
  room: {
    players: [prof, ana],
    panes: { ana: { code: 'x = 1', output: '', error: false } },
    seats: [],
    whiteboard: { content: { kind: 'code', code: 'FizzBuzz', output: '' }, spotlight: null },
    chat: [{ player_id: 'prof', text: 'hi', sent_at: 1 }],
  },
};

describe('handlers', () => {
  it('lobby updates the join screen info', () => {
    const s = reduce(initialState, { type: 'lobby', player_count: 3, professor_taken: true, full: false });
    expect(s.lobby).toEqual({ playerCount: 3, professorTaken: true, full: false });
  });

  it('welcome loads the whole room', () => {
    const s = reduce(initialState, welcome);
    expect(s.myId).toBe('ana');
    expect(Object.keys(s.players)).toEqual(['prof', 'ana']);
    expect(s.board.problem).toBe('FizzBuzz');
    expect(s.panes.ana.text).toBe('x = 1');
    expect(s.log.map((l) => l.text)).toEqual(['hi', 'You joined as student.']);
  });

  it('a join error before joining shows on the join screen', () => {
    const s = reduce({ ...initialState, joining: true }, { type: 'error', code: 'professor_taken', message: 'x' });
    expect(s.joining).toBe(false);
    expect(s.joinError).toBe('Someone else is already the professor.');
  });

  it('an error after joining becomes a notice', () => {
    const s = reduce(initialState, welcome, { type: 'error', code: 'not_allowed', message: "a professor can't sit" });
    expect(s.notice.text).toBe("A professor can't sit.");
  });

  it('players join, move, sit and leave', () => {
    const bo = { ...ana, id: 'bo', name: 'Bo' };
    let s = reduce(initialState, welcome, { type: 'player_joined', player: bo });
    expect(s.players.bo.name).toBe('Bo');

    s = reduce(s, { type: 'player_moved', player_id: 'bo', position: { x: 2, y: 0, z: 3, ry: 0 } });
    expect(s.players.bo.position.x).toBe(2);

    s = reduce(s, { type: 'seat_changed', player_id: 'bo', seat: 0 });
    expect(s.players.bo.seat).toBe(0);
    expect(s.players.bo.position.x).toBe(-3.32);

    s = reduce(s, { type: 'player_left', player_id: 'bo' });
    expect(s.players.bo).toBeUndefined();
    expect(s.log.at(-1).text).toBe('Bo left');
  });

  it('updates never change the old state object', () => {
    const before = reduce(initialState, welcome);
    const after = reduce(before, { type: 'hand_changed', player_id: 'ana', up: true });
    expect(before.players.ana.hand).toBe(false);
    expect(after.players.ana.hand).toBe(true);
    expect(after.players.prof).toBe(before.players.prof); // untouched players are reused
  });

  it('spotlight clears when the spotlighted student leaves', () => {
    const s = reduce(initialState, welcome, { type: 'spotlight_changed', student_id: 'ana' }, { type: 'player_left', player_id: 'ana' });
    expect(s.board.spotlight).toBeNull();
  });

  it('chat goes to the log and a bubble', () => {
    const s = reduce(initialState, welcome, { type: 'chat_posted', player_id: 'prof', text: 'hello', sent_at: 5 });
    expect(s.log.at(-1)).toEqual({ kind: 'chat', playerId: 'prof', name: 'Prof', text: 'hello' });
    expect(s.bubbles.prof.text).toBe('hello');
  });

  it('unknown message types are ignored', () => {
    expect(applyMessage(initialState, { type: 'nope' })).toEqual({});
  });
});

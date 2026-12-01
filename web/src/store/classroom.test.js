import { beforeEach, describe, expect, it } from 'vitest';
import { initialState, useClassroom } from './classroom.js';

const player = (id, role, seat = null) => ({ id, name: id, role, avatar: { variant: 'zen', index: 12 }, position: { x: 0, y: 0, z: 0, ry: 0 }, seat, hand: false });

describe('store actions', () => {
  beforeEach(() => useClassroom.setState({ ...initialState }));

  it('a professor gets a notice instead of sitting', () => {
    useClassroom.setState({ myId: 'p', players: { p: player('p', 'professor') } });
    useClassroom.getState().sit(0);
    expect(useClassroom.getState().notice.text).toBe('Only students can sit.');
  });

  it('a taken seat gets a notice', () => {
    useClassroom.setState({ myId: 'a', players: { a: player('a', 'student'), b: player('b', 'student', 4) } });
    useClassroom.getState().sit(4);
    expect(useClassroom.getState().notice.text).toBe('That seat is taken.');
  });

  it('jumping counts up for me, but not while seated', () => {
    useClassroom.setState({ myId: 'a', players: { a: player('a', 'student') } });
    useClassroom.getState().jump();
    expect(useClassroom.getState().jumps.a).toBe(1);
    useClassroom.setState({ players: { a: player('a', 'student', 2) } });
    useClassroom.getState().jump();
    expect(useClassroom.getState().jumps.a).toBe(1);
  });
});

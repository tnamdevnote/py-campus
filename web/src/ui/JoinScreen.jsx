import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useClassroom } from '../store/classroom.js';

const FAMOUS = ['Ada', 'Guido', 'Grace', 'Linus', 'Alan', 'Barbara', 'Ken', 'Margaret', 'Dennis', 'Katherine'];
const randomName = () => `${FAMOUS[Math.floor(Math.random() * FAMOUS.length)]} ${Math.floor(10 + Math.random() * 90)}`;

function statusLine({ status, closeCode, lobby, joining, joinError, maxPlayers }) {
  if (status === 'connecting') return 'Connecting…';
  if (status === 'closed' && closeCode === 1013) return 'The classroom is busy right now. Reload to try again in a minute.';
  if (status === 'closed') return 'Could not reach the classroom server. Reload to try again.';
  if (joining) return 'Joining…';
  if (joinError) return joinError;
  if (lobby.full) return `The classroom is full (${maxPlayers} people). Try again soon.`;
  return `${lobby.playerCount}/${maxPlayers} in class${lobby.professorTaken ? '' : ' · no professor yet'}`;
}

export default function JoinScreen() {
  // useState with a function: pick the random name once, on the first render.
  const [name, setName] = useState(randomName);
  // Pick only what this screen shows. useShallow makes the component
  // re-render only when one of these fields changes, not on every update.
  const state = useClassroom(useShallow((s) => ({
    status: s.status, closeCode: s.closeCode, lobby: s.lobby, joining: s.joining, joinError: s.joinError, maxPlayers: s.maxPlayers, join: s.join,
  })));
  const { status, lobby, joining, join } = state;
  const closed = status !== 'open' || joining;

  return (
    <div className="join">
      <form onSubmit={(e) => { e.preventDefault(); if (!closed && !lobby.full) join(name, 'student'); }}>
        <h1>🐍 PyCampus Classroom</h1>
        <p>Pick a nickname and a role.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoFocus
          onFocus={(e) => e.target.select()} aria-label="Nickname" autoComplete="off" />
        <div className="roles">
          <button type="submit" disabled={closed || lobby.full}>Student</button>
          <button type="button" className="alt" disabled={closed || lobby.full || lobby.professorTaken}
            onClick={() => join(name, 'professor')}>
            {lobby.professorTaken ? 'Professor (taken)' : 'Professor'}
          </button>
        </div>
        <div className="join-msg" role="status">{statusLine(state)}</div>
      </form>
    </div>
  );
}

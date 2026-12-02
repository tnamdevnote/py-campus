import Room from './Room.jsx';
import Whiteboard from './Whiteboard.jsx';
import { Desk, ProfessorDesk, SideTable } from './Furniture.jsx';
import Chair from './Chair.jsx';
import { DESKS, SEATS } from './layout.js';
import { useShallow } from 'zustand/react/shallow';
import { useClassroom } from '../store/classroom.js';

// The whole static classroom. Each piece is its own component, and the
// lists of desks and seats come from layout.js, so this file just arranges them.
export default function Classroom({ onSeatClick, onBoardClick }) {
  // Which seat numbers are taken, e.g. [3, 17]. Re-renders only when that list changes.
  const taken = useClassroom(useShallow((s) => Object.values(s.players).map((p) => p.seat).filter((x) => x != null)));
  return (
    <>
      <color attach="background" args={['#2a2f3a']} />
      <hemisphereLight args={['#fff4e0', '#404050', 1.1]} />
      <directionalLight position={[6, 12, 6]} intensity={0.9} />

      <Room />
      <Whiteboard onClick={onBoardClick} />
      <ProfessorDesk />
      <SideTable />
      {DESKS.map((d, i) => <Desk key={i} x={d.x} z={d.z} />)}
      {SEATS.map((s) => <Chair key={s.index} seat={s} onClick={onSeatClick} taken={taken.includes(s.index)} />)}
    </>
  );
}

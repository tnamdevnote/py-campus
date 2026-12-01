import Room from './Room.jsx';
import Whiteboard from './Whiteboard.jsx';
import { Desk, ProfessorDesk } from './Furniture.jsx';
import Chair from './Chair.jsx';
import { DESKS, SEATS } from './layout.js';

// The whole static classroom. Each piece is its own component, and the
// lists of desks and seats come from layout.js, so this file just arranges them.
export default function Classroom({ onSeatClick }) {
  return (
    <>
      <color attach="background" args={['#2a2f3a']} />
      <hemisphereLight args={['#fff4e0', '#404050', 1.1]} />
      <directionalLight position={[6, 12, 6]} intensity={0.9} />

      <Room />
      <Whiteboard />
      <ProfessorDesk />
      {DESKS.map((d, i) => <Desk key={i} x={d.x} z={d.z} />)}
      {SEATS.map((s) => <Chair key={s.index} seat={s} onClick={onSeatClick} />)}
    </>
  );
}

import { BEVOS } from '../scene/bevo.js';
import { selectMe, selectProfessor, useClassroom } from '../store/classroom.js';

export default function Hud() {
  const me = useClassroom(selectMe);
  const professor = useClassroom(selectProfessor);
  const count = useClassroom((s) => Object.keys(s.players).length);
  const max = useClassroom((s) => s.maxPlayers);
  const isProf = me.role === 'professor';

  return (
    <div className="hud">
      <div>
        <b>{count}</b>/{max} in class · You are <b>{isProf ? 'the professor' : 'a student'}</b>
        {' · '}Professor: {professor ? professor.name : 'none yet'}
        {' · '}Your Bevo: {BEVOS[me.avatar.index]?.name}
      </div>
      <div>
        {isProf
          ? 'Arrows: walk · Space: jump · Enter: chat · B: board (post a problem, spotlight a student) · Drag: turn view · Scroll: zoom · C: reset view'
          : 'Arrows: walk · Space: jump · Click a chair: sit · Enter: chat · H: raise hand · B: board (your code) · Drag: turn view · Scroll: zoom · C: reset view'}
      </div>
    </div>
  );
}

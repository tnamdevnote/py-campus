import { useEffect } from 'react';
import { selectMe, useClassroom } from '../store/classroom.js';
import { isTyping } from './keys.js';

// The buttons at the bottom right, and their keys: H raises your hand,
// B opens the whiteboard, Escape un-zooms.
export default function Actions() {
  const me = useClassroom(selectMe);
  const raiseHand = useClassroom((s) => s.raiseHand);
  const setZoom = useClassroom((s) => s.setZoom);
  const openBoard = useClassroom((s) => s.openBoard);
  const isStudent = me.role === 'student';

  useEffect(() => {
    const onKey = (e) => {
      if (isTyping() || useClassroom.getState().boardOpen) return;
      if ((e.key === 'h' || e.key === 'H') && isStudent) raiseHand(!me.hand);
      if (e.key === 'b' || e.key === 'B') openBoard();
      if (e.key === 'Escape') setZoom(null);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [isStudent, me.hand, raiseHand, setZoom, openBoard]);

  return (
    <div className="actions">
      {isStudent && (
        <button className={me.hand ? 'on' : ''} onClick={() => raiseHand(!me.hand)} title="Raise hand (H)">
          ✋ {me.hand ? 'Lower hand' : 'Raise hand'}
        </button>
      )}
      <button onClick={() => openBoard()} title="Open the whiteboard (B)">📋 Board</button>
    </div>
  );
}

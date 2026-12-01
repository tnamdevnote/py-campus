import { useEffect } from 'react';
import { selectMe, useClassroom } from '../store/classroom.js';

// The buttons at the bottom right, and their keys: H raises your hand, Escape un-zooms.
export default function Actions() {
  const me = useClassroom(selectMe);
  const raiseHand = useClassroom((s) => s.raiseHand);
  const setZoom = useClassroom((s) => s.setZoom);
  const isStudent = me.role === 'student';

  useEffect(() => {
    const onKey = (e) => {
      if (document.activeElement?.matches('input, textarea, .cm-content')) return;
      if ((e.key === 'h' || e.key === 'H') && isStudent) raiseHand(!me.hand);
      if (e.key === 'Escape') setZoom(null);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [isStudent, me.hand, raiseHand, setZoom]);

  return (
    <div className="actions">
      {isStudent && (
        <button className={me.hand ? 'on' : ''} onClick={() => raiseHand(!me.hand)} title="Raise hand (H)">
          ✋ {me.hand ? 'Lower hand' : 'Raise hand'}
        </button>
      )}
    </div>
  );
}

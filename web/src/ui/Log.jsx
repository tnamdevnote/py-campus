import { useEffect, useRef } from 'react';
import { useClassroom } from '../store/classroom.js';

// Chat and "Ana is here" messages, newest at the bottom.
export default function Log() {
  const log = useClassroom((s) => s.log);
  const professorId = useClassroom((s) => Object.values(s.players).find((p) => p.role === 'professor')?.id);
  const box = useRef(null);

  // After each new line, scroll to the bottom.
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [log]);

  if (!log.length) return null;
  return (
    <div className="log" ref={box}>
      {log.map((line, i) => line.kind === 'sys'
        ? <div key={i} className="sys">{line.text}</div>
        : <div key={i}><b>{line.name}{line.playerId === professorId ? ' (Prof.)' : ''}:</b> {line.text}</div>)}
    </div>
  );
}

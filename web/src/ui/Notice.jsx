import { useEffect, useState } from 'react';
import { useClassroom } from '../store/classroom.js';

// A short message at the top, like "That seat is taken." It hides after 4.5 s.
export default function Notice() {
  const notice = useClassroom((s) => s.notice);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notice) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 4500);
    return () => clearTimeout(timer); // a newer notice restarts the timer
  }, [notice]);

  return visible ? <div className="notice" role="status">{notice.text}</div> : null;
}

import { useEffect, useRef, useState } from 'react';
import { useClassroom } from '../store/classroom.js';
import { isTyping } from './keys.js';

// The chat input. Enter (anywhere) focuses it, Enter again sends, Escape leaves it.
export default function ChatBox() {
  const [text, setText] = useState('');
  const input = useRef(null);
  const chat = useClassroom((s) => s.chat);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Enter' || isTyping() || useClassroom.getState().boardOpen) return;
      e.preventDefault();
      input.current?.focus();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const onKeyDown = (e) => {
    if (e.key === 'Enter') { chat(text); setText(''); input.current.blur(); }
    else if (e.key === 'Escape') input.current.blur();
    e.stopPropagation(); // typing "h" or Space here shouldn't raise a hand or jump
  };

  return (
    <div className="chat">
      <input ref={input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
        maxLength={200} placeholder="Press Enter to chat" autoComplete="off" aria-label="Chat message" />
    </div>
  );
}

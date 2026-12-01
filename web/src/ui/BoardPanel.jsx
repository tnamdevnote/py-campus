import { useEffect, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { indentUnit } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { useShallow } from 'zustand/react/shallow';
import { selectMe, useClassroom } from '../store/classroom.js';
import { pythonLoaded, runPython } from '../python/runner.js';

const extensions = [python(), indentUnit.of('    ')]; // Python style: 4 spaces

// The whiteboard popup: a Problem tab, then one tab per student's code.
export default function BoardPanel() {
  const me = useClassroom(selectMe);
  const isProf = me.role === 'professor';
  const students = useClassroom(useShallow((s) => Object.values(s.players).filter((p) => p.role === 'student')));
  const { activeTab, spotlight, setTab, closeBoard } = useClassroom(useShallow((s) => ({
    activeTab: s.activeTab, spotlight: s.board.spotlight, setTab: s.setTab, closeBoard: s.closeBoard,
  })));
  const spotName = students.find((p) => p.id === spotlight)?.name;

  // If the open tab's student left, fall back to the Problem tab.
  const tab = activeTab === 'problem' || students.some((p) => p.id === activeTab) ? activeTab : 'problem';

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeBoard(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [closeBoard]);

  return (
    <div className="board" role="dialog" aria-label="Whiteboard">
      <div className="board-head">
        <h2>📋 Whiteboard</h2>
        {spotName && <span className="spot">🔦 Spotlight: {spotName}</span>}
        <button className="board-close" onClick={closeBoard}>Close (Esc)</button>
      </div>
      <div className="board-body">
        <nav className="tabs">
          <button className={tab === 'problem' ? 'active' : ''} onClick={() => setTab('problem')}>📋 Problem</button>
          {!students.length && <div className="empty">No students yet</div>}
          {students.map((p) => (
            <button key={p.id} className={tab === p.id ? 'active' : ''} onClick={() => setTab(p.id)}>
              {p.id === me.id ? 'You' : p.name}{p.hand ? ' ✋' : ''}{spotlight === p.id ? ' 🔦' : ''}
            </button>
          ))}
        </nav>
        {tab === 'problem'
          ? <ProblemPane isProf={isProf} />
          : <CodePane key={tab} studentId={tab} isMine={tab === me.id} isProf={isProf} />}
      </div>
    </div>
  );
}

function ProblemPane({ isProf }) {
  const problem = useClassroom((s) => s.board.problem);
  const hasProfessor = useClassroom((s) => Object.values(s.players).some((p) => p.role === 'professor'));
  const { postProblem, spotlightId, spotlight, notify } = useClassroom(useShallow((s) => ({
    postProblem: s.postProblem, spotlightId: s.board.spotlight, spotlight: s.spotlight, notify: s.notify,
  })));
  const [draft, setDraft] = useState(problem); // the professor's text before posting

  if (!isProf) {
    return (
      <div className="pane">
        <div className="pane-title"><span className="who">Problem</span></div>
        <div className="problem-view">{problem || (hasProfessor ? 'The professor has not posted a problem yet.' : 'No professor yet.')}</div>
      </div>
    );
  }
  return (
    <div className="pane">
      <div className="pane-title">
        <span className="who">Problem</span>
        <button className="btn primary" onClick={() => { postProblem(draft); notify('Problem posted.'); }}>Post to whiteboard</button>
        {spotlightId && <button className="btn" onClick={() => spotlight(null)}>Clear spotlight</button>}
      </div>
      <textarea className="problem-edit" value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)}
        placeholder="Write a problem for the class, then post it to the whiteboard." />
    </div>
  );
}

function CodePane({ studentId, isMine, isProf }) {
  const pane = useClassroom((s) => s.panes[studentId]) ?? { text: '', output: '', error: false };
  const name = useClassroom((s) => s.players[studentId]?.name);
  const spotlightId = useClassroom((s) => s.board.spotlight);
  const { editMyCode, setMyOutput, spotlight } = useClassroom(useShallow((s) => ({
    editMyCode: s.editMyCode, setMyOutput: s.setMyOutput, spotlight: s.spotlight,
  })));
  // Running someone else's code shows the result only on my screen.
  const [localRun, setLocalRun] = useState(null);
  const [running, setRunning] = useState(null);

  const run = async () => {
    setRunning(pythonLoaded() ? 'Running…' : 'Loading Python (the first run takes a few seconds)…');
    const { out, error } = await runPython(pane.text);
    const text = out.trim() || '(no output)';
    setRunning(null);
    if (isMine) setMyOutput(text, error);
    else setLocalRun({ out: `${text}\n(ran on your computer only)`, error });
  };

  const shown = running ?? localRun?.out ?? pane.output;
  const isError = running ? false : localRun ? localRun.error : pane.error;
  const spotOn = spotlightId === studentId;

  return (
    <div className="pane">
      <div className="pane-title">
        <span className="who">{isMine ? 'Your code' : `${name}'s code (live, read-only)`}</span>
        <button className="btn primary" onClick={run} disabled={!!running}>▶ Run</button>
        {isProf && (
          <button className={`btn${spotOn ? '' : ' primary'}`} onClick={() => spotlight(spotOn ? null : studentId)}>
            {spotOn ? 'Clear spotlight' : '🔦 Spotlight on board'}
          </button>
        )}
      </div>
      <div className="editor">
        <CodeMirror value={pane.text} height="100%" theme={oneDark} extensions={extensions}
          editable={isMine} readOnly={!isMine} autoFocus={isMine}
          onChange={isMine ? editMyCode : undefined}
          basicSetup={{ foldGutter: false, highlightActiveLine: isMine, autocompletion: false }} />
      </div>
      {shown && <pre className={`output${isError ? ' err' : ''}`}>{shown}</pre>}
    </div>
  );
}

import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import Classroom from './scene/Classroom.jsx';
import IdleCamera from './scene/IdleCamera.jsx';
import FollowCamera from './scene/FollowCamera.jsx';
import Players from './scene/Players.jsx';
import PlayerControls from './scene/PlayerControls.jsx';
import { useClassroom } from './store/classroom.js';
import JoinScreen from './ui/JoinScreen.jsx';
import Hud from './ui/Hud.jsx';
import Log from './ui/Log.jsx';
import Notice from './ui/Notice.jsx';
import ChatBox from './ui/ChatBox.jsx';
import Actions from './ui/Actions.jsx';
import BoardPanel from './ui/BoardPanel.jsx';

export default function App() {
  const connect = useClassroom((s) => s.connect);
  const joined = useClassroom((s) => s.myId !== null);
  const sit = useClassroom((s) => s.sit);
  const openBoard = useClassroom((s) => s.openBoard);
  const boardOpen = useClassroom((s) => s.boardOpen);
  const spotlight = useClassroom((s) => s.board.spotlight);
  const lost = useClassroom((s) => s.myId !== null && s.status === 'closed');

  useEffect(() => { connect(); }, [connect]); // open the WebSocket once
  useEffect(() => { if (joined) useClassroom.getState().initMyPane(); }, [joined]);

  return (
    <div className="app">
      <Canvas flat camera={{ fov: 55, near: 0.1, far: 100, position: [0, 7, 12] }} dpr={[1, 2]}>
        <Classroom onSeatClick={joined ? sit : undefined}
          onBoardClick={joined ? () => openBoard(spotlight ?? undefined) : undefined} />
        <Players />
        {joined ? <><PlayerControls /><FollowCamera /></> : <IdleCamera />}
      </Canvas>
      {joined ? (
        <>
          <Hud />
          <Log />
          <Notice />
          {lost && <div className="notice">Lost the connection to the classroom. Reload to rejoin.</div>}
          <ChatBox />
          <Actions />
          {boardOpen && <BoardPanel />}
        </>
      ) : (
        <JoinScreen />
      )}
    </div>
  );
}

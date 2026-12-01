import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import Classroom from './scene/Classroom.jsx';
import IdleCamera from './scene/IdleCamera.jsx';
import { useClassroom } from './store/classroom.js';
import JoinScreen from './ui/JoinScreen.jsx';
import Hud from './ui/Hud.jsx';
import Log from './ui/Log.jsx';
import Notice from './ui/Notice.jsx';

export default function App() {
  const connect = useClassroom((s) => s.connect);
  const joined = useClassroom((s) => s.myId !== null);

  useEffect(() => { connect(); }, [connect]); // open the WebSocket once

  return (
    <div className="app">
      <Canvas flat camera={{ fov: 55, near: 0.1, far: 100, position: [0, 7, 12] }} dpr={[1, 2]}>
        <Classroom onSeatClick={(index) => console.log('seat', index)} />
        <IdleCamera />
      </Canvas>
      {joined ? (
        <>
          <Hud />
          <Log />
          <Notice />
        </>
      ) : (
        <JoinScreen />
      )}
    </div>
  );
}

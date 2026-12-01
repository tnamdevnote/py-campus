import { Canvas } from '@react-three/fiber';
import Classroom from './scene/Classroom.jsx';
import IdleCamera from './scene/IdleCamera.jsx';

export default function App() {
  return (
    <div className="app">
      <Canvas flat camera={{ fov: 55, near: 0.1, far: 100, position: [0, 7, 12] }} dpr={[1, 2]}>
        <Classroom onSeatClick={(index) => console.log('seat', index)} />
        <IdleCamera />
      </Canvas>
      <div className="hud">
        <b>PyCampus</b> · step 1: the room. Hover and click a chair.
      </div>
    </div>
  );
}

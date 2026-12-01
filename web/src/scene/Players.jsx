import { useShallow } from 'zustand/react/shallow';
import { useClassroom } from '../store/classroom.js';
import Avatar from './Avatar.jsx';

// One <Avatar> per person in the room. useShallow: re-render only when
// someone joins or leaves, not when someone moves.
export default function Players() {
  const ids = useClassroom(useShallow((s) => Object.keys(s.players)));
  return ids.map((id) => <Avatar key={id} id={id} />);
}

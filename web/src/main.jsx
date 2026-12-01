import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// In development, expose the store for poking at in the browser console:
//   __pc.store.getState().players
if (import.meta.env.DEV) {
  const [{ useClassroom }, { avatarGroups }] = await Promise.all([import('./store/classroom.js'), import('./scene/movement.js')]);
  window.__pc = { store: useClassroom, avatarGroups };
}

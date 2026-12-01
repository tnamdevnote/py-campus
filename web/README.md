# Py Campus web client (Vite + React Three Fiber)

The new browser client, being rebuilt step by step from the single-file
`server/client/index.html`. It talks to the Python server in `server/`.

## Run it

```bash
cd web
npm install
npm run dev          # http://localhost:5173
```

From step 2 on, also run the Python server (`uvicorn pycampus.app:app --reload`
in `server/`). Vite forwards `/ws` to it, see `vite.config.js`.

## Layout

```
web/
  index.html            the page shell; React mounts into #root
  vite.config.js        dev server, and the /ws proxy to the Python server
  src/
    main.jsx            starts React
    App.jsx             the <Canvas> (3D) plus the HTML overlays
    styles.css          plain CSS
    scene/
      layout.js         positions of desks, the 20 seats, the board (matches the server)
      Classroom.jsx     puts the room together
      Room.jsx          floor, walls, windows
      Furniture.jsx     Desk, ProfessorDesk
      Chair.jsx         a clickable seat (R3F pointer events)
      Whiteboard.jsx    the board, drawn on a canvas texture
      IdleCamera.jsx    the slow camera drift before you join
```

## Plan

1. [x] Vite + R3F room
2. [ ] Join screen + WebSocket store
3. [ ] Avatars and movement
4. [ ] Chat, hand, seats
5. [ ] Whiteboard, editor, Pyodide

# Py Campus web client (Vite + React Three Fiber)

The new browser client, being rebuilt step by step from the single-file
`server/client/index.html`. It talks to the Python server in `server/`.

## Run it

```bash
cd web
npm install
npm run dev          # http://localhost:5173
```

Also run the Python server in another terminal (`uvicorn pycampus.app:app --reload`
in `server/`). Vite forwards `/ws` to it, see `vite.config.js`.

`npm test` runs the client tests (Vitest).

## Layout

```
web/
  index.html            the page shell; React mounts into #root
  vite.config.js        dev server, and the /ws proxy to the Python server
  src/
    main.jsx            starts React
    App.jsx             the <Canvas> (3D) plus the HTML overlays
    styles.css          plain CSS
    store/
      classroom.js      Zustand store: the WebSocket, all room state, and actions (join, send)
      handlers.js       one pure function per server message: (state, message) -> changes
      handlers.test.js  tests for those functions
      classroom.test.js tests for the store actions (sit, jump)
    ui/
      JoinScreen.jsx    nickname + Student/Professor (disabled while a professor is in)
      Hud.jsx           who's here, your role, your Bevo, the keys
      Log.jsx           chat and join/leave lines
      Notice.jsx        short messages like "That seat is taken."
      ChatBox.jsx       Enter to type, Enter to send
      Actions.jsx       the Raise hand button (students) and the H / Escape keys
    scene/
      layout.js         positions of desks, the 20 seats, the board (matches the server)
      Classroom.jsx     puts the room together
      Room.jsx          floor, walls, windows
      Furniture.jsx     Desk, ProfessorDesk
      Chair.jsx         a clickable seat (R3F pointer events)
      Whiteboard.jsx    the board, drawn on a canvas texture
      IdleCamera.jsx    the slow camera drift before you join
      bevo.js           the 15 Bevo avatars (copied from the root bevo.js)
      Players.jsx       one <Avatar> per person in the room
      Avatar.jsx        a Bevo + name tag; glides to its position in useFrame
      PlayerControls.jsx arrow keys walk, Space jumps, sends "move" 10 times a second
      FollowCamera.jsx  the camera behind you after you join
      movement.js       per-frame data kept outside React (my target, avatar groups, collisions)
```

## Plan

1. [x] Vite + R3F room
2. [x] Join screen + WebSocket store
3. [x] Avatars and movement
4. [x] Chat, hand, seats
5. [ ] Whiteboard, editor, Pyodide

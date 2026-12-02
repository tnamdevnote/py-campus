# PyCampus Classroom

A small 3D web classroom for practicing Python together. Students and one professor join from a link, take a seat, write Python in live code panes that everyone can watch, and run it in the browser. The professor posts problems on the whiteboard and spotlights a student's code for the whole room.

**Live demo:** https://py-campus.vercel.app

- [Project overview and agreed features](docs/overview.md)
- [System architecture (planned Python/FastAPI version)](docs/architecture.md)
- [UML class diagrams](docs/uml.md)

## How to use it

1. Open the link, type a nickname, and pick **Student** or **Professor**. Only one professor at a time; the button is disabled while someone holds it.
2. **Arrow keys** walk. **Click a chair** to sit; arrows stand you up.
3. **Enter** to chat. **H** raises or lowers your hand.
4. **B** (or click the whiteboard) opens the board:
   - **Students** write code in their own tab and press **Run**. Everyone can watch every student's tab live.
   - **The professor** writes a problem in the Problem tab and posts it, and can **Spotlight** any student's tab onto the big board.
5. When the professor leaves, the spotlight clears and anyone can take the professor role. The class keeps going.

Up to 25 people (24 students and a professor). No login and nothing is saved.

### Bevo avatars

Everyone shows up as a 3D Bevo longhorn. When you join, you get one of 15 Bevos at random (Texas Fan, Graduate, Coffee Run, Cheerleader, Scientist, A+ Student, Book Carrier, Cyclist, Phone Walker, Guitarist, Runner, Traveler, Meditator, Photographer, Explorer), preferring one nobody in the room has yet. The HUD shows which one you got. Open `avatars.html` to see all of them side by side.

## How it's built (demo version)

- `index.html` is the whole app: three.js for the 3D room, CodeMirror for the editor, and Pyodide (Python compiled to WebAssembly) in a Web Worker to run code. Runs stop after 10 seconds.
- Hosted on Vercel as a static page. Live sync goes through **Supabase Realtime**: presence for who's here (name, role, seat, hand), broadcast for movement, chat, code and the whiteboard. The Supabase URL and anon/publishable key in `index.html` are public by design.
- `bevo.js` builds the Bevo avatars from three.js primitives (no model files), and `avatars.html` is a gallery of them.
- `server.js` is an optional local relay: `node server.js` (Node 18+, no install), then open http://localhost:3000. It stands in for Supabase so you can run the classroom offline on one network. Browsers allow about 6 open connections per site, so use separate browsers or devices for more than 5 people in local mode.

## Python version (in progress)

`server/` is the rebuild with a Python backend: a FastAPI WebSocket server that holds the room state in Python classes, so the server decides who can sit where and who is the professor. It serves its own copy of the page:

```bash
cd server
pip install -r requirements-dev.txt
uvicorn pycampus.app:app --reload     # then open http://localhost:8000
```

See [server/README.md](server/README.md) for the layout and the tests.

### Deploy (Render)

The `Dockerfile` builds the React app and serves it from FastAPI, so the page and the `/ws` WebSocket are one site. To put it online:

1. Sign in at [render.com](https://render.com) with GitHub.
2. **New > Blueprint**, pick this repo. Render reads `render.yaml`, builds the Dockerfile, and redeploys on every push to `main`.
3. Open the `https://<name>.onrender.com` address it gives you.

It must run as **one** process (the room lives in memory). Optional settings, as environment variables:
`PYCAMPUS_ALLOWED_ORIGINS` (sites allowed to open `/ws`), `PYCAMPUS_MAX_CONNECTIONS` (default 30),
`PYCAMPUS_RATE_PER_SEC` / `PYCAMPUS_RATE_BURST` (default 20 / 40 messages). See `server/pycampus/settings.py`.

To try the production setup locally: `cd web && npm run build`, then `cd server && uvicorn pycampus.app:app` and open http://localhost:8000 (the older single-file page moves to `/classic`).

`web/` is a new client for the Python server, built with Vite, React, React Three Fiber and Zustand. Run the Python server, then `cd web && npm install && npm run dev` and open http://localhost:5173. See [web/README.md](web/README.md).

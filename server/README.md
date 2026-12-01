# Py Campus backend (Python)

The Python rebuild of the classroom server, built step by step from the UML in the
Py Campus FigJam board. The browser client (`index.html`) stays as it is for now.

## Run the tests

```bash
cd server
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
pytest
```

## Run the server

```bash
cd server
uvicorn pycampus.app:app --reload
```

Open http://localhost:8000 in two browser windows to try the classroom. The page
is `client/index.html`, a copy of the main `index.html` that talks to this server
over the WebSocket at `/ws` instead of Supabase. `http://localhost:8000/health`
shows who's in the room.

The Supabase version in the repo root still runs the live demo on Vercel, because
Vercel can't host a Python WebSocket server. Once this server is hosted somewhere,
`client/index.html` can replace the root `index.html`.

## Layout

```
server/
  client/
    index.html       the classroom page, using the Python server instead of Supabase
  pycampus/
    domain/          classroom rules as plain Python classes (no FastAPI)
      actions.py     Action enum: MOVE, JUMP, CHAT, SIT, SPOTLIGHT, ...
      roles.py       Role (abstract), Student, Professor, make_role()
      player.py      Player
      seat.py        Seat
      position.py    Position (frozen dataclass)
      avatar.py      Avatar + Avatar.random()
      code_pad.py    CodePad (code + output text; the server never runs it)
      room.py        Room (the one classroom), Bounds, LobbyStatus, the 20 seats
      board.py       Whiteboard, BoardContent (abstract), CodeContent
      chat.py        Chat (keeps the last 50), ChatMessage
      errors.py      DomainError and the rule errors
    protocol/        the JSON on the wire (Pydantic), no networking
      client_messages.py  browser -> server: Join, Move, Sit, SendChat, ... each with handle()
      server_messages.py  server -> browser: Welcome, PlayerMoved, SeatChanged, Error, ...
      outgoing.py         Outgoing(message, to) and Audience: SENDER, OTHERS, EVERYONE
      dispatcher.py       Dispatcher: parse -> msg.handle(room, sender) -> catch errors
    transport/
      connections.py ConnectionManager: open sockets, sends each message to its Audience
    app.py           FastAPI app: the page at /, GET /health, and the /ws WebSocket
  tests/             pytest
```

## Build plan

1. [x] Domain: `Action`, `Role`, `Student`, `Professor`, `Position`, `Avatar`, `CodePad`, `Player`, `Seat`
2. [x] Domain: `Room`, `Whiteboard`, `BoardContent`, `Chat`
3. [x] Protocol: Pydantic messages and the `Dispatcher`
4. [x] FastAPI `/ws` endpoint and `ConnectionManager`
5. [x] Switch the browser client from Supabase to the WebSocket server

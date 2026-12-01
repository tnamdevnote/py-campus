"""The FastAPI app: the classroom page, /health, and the /ws WebSocket.

Run it with:  uvicorn pycampus.app:app --reload
Then open http://localhost:8000.

If the React app has been built (cd web && npm run build), it is served at /
and the older single-file page moves to /classic. Otherwise the single-file
page is served at /.

Each browser tab is one connection with its own id. The loop for a connection:
  open   -> check Origin and the connection cap, then Dispatcher.on_connect()
  text   -> rate limit, then Dispatcher.dispatch(...)   (join, move, chat, ...)
  closed -> Dispatcher.on_disconnect()                  (leave the room)
Everything the Dispatcher returns goes through ConnectionManager.deliver().
"""

from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from pycampus.domain import Room
from pycampus.protocol import Dispatcher
from pycampus.settings import REPO_DIR, SERVER_DIR, Settings
from pycampus.transport import ConnectionManager, TokenBucket, origin_allowed

CLASSIC_PAGE = SERVER_DIR / "client" / "index.html"
SHARED_FILES = {"/bevo.js": REPO_DIR / "bevo.js", "/avatars.html": REPO_DIR / "avatars.html"}

# WebSocket close codes the browser can show a message for.
CLOSE_POLICY = 1008      # not allowed (wrong Origin)
CLOSE_TRY_LATER = 1013   # too many connections right now


def create_app(room: Room | None = None, settings: Settings | None = None) -> FastAPI:
    """Build an app around a Room. Tests pass their own Room and Settings."""
    room = room or Room()
    settings = settings or Settings.from_env()
    dispatcher = Dispatcher(room)
    manager = ConnectionManager(in_room=lambda cid: cid in {p.id for p in room.players})

    app = FastAPI(title="Py Campus")
    app.state.room = room
    app.state.manager = manager
    app.state.settings = settings

    @app.get("/health")
    def health() -> dict:
        return {"ok": True, "connections": len(manager), **room.lobby_status().to_dict()}

    @app.websocket("/ws")
    async def classroom(ws: WebSocket) -> None:
        if not origin_allowed(ws.headers.get("origin"), ws.headers.get("host"), settings.allowed_origins):
            await ws.close(code=CLOSE_POLICY)
            return
        if len(manager) >= settings.max_connections:
            await ws.accept()
            await ws.close(code=CLOSE_TRY_LATER, reason="The classroom is busy. Try again soon.")
            return

        await ws.accept()
        conn_id = uuid4().hex[:8]
        bucket = TokenBucket(settings.rate_per_sec, settings.rate_burst)
        manager.add(conn_id, ws)
        try:
            await manager.deliver(conn_id, dispatcher.on_connect())
            while True:
                frame = await ws.receive()
                if frame["type"] == "websocket.disconnect":
                    break
                if not bucket.allow():
                    continue                      # too fast: drop it
                raw = frame.get("text") or frame.get("bytes") or b""
                await manager.deliver(conn_id, dispatcher.dispatch(conn_id, raw))
        except WebSocketDisconnect:
            pass
        finally:
            manager.remove(conn_id)
            await manager.deliver(conn_id, dispatcher.on_disconnect(conn_id))

    _add_pages(app, settings.web_dist)
    return app


def _add_pages(app: FastAPI, web_dist: Path) -> None:
    for url, path in SHARED_FILES.items():
        app.add_api_route(url, _file_route(path), methods=["GET"], include_in_schema=False)
    if (web_dist / "index.html").is_file():
        app.add_api_route("/classic", _file_route(CLASSIC_PAGE), methods=["GET"], include_in_schema=False)
        # Last, so /ws, /health and the routes above win. html=True serves index.html at /.
        app.mount("/", StaticFiles(directory=web_dist, html=True), name="web")
    else:
        app.add_api_route("/", _file_route(CLASSIC_PAGE), methods=["GET"], include_in_schema=False)


def _file_route(path: Path):
    def serve() -> FileResponse:
        return FileResponse(path, headers={"Cache-Control": "no-cache"})
    return serve


app = create_app()

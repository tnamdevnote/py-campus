"""The FastAPI app: one WebSocket endpoint, /ws, for the one classroom.

Run it with:  uvicorn pycampus.app:app --reload

Each browser tab is one connection with its own id. The loop for a connection:
  open   -> Dispatcher.on_connect()    (send the lobby status)
  text   -> Dispatcher.dispatch(...)   (join, move, chat, ...)
  closed -> Dispatcher.on_disconnect() (leave the room)
Everything the Dispatcher returns goes through ConnectionManager.deliver().
"""

from uuid import uuid4

from fastapi import FastAPI, WebSocket, WebSocketDisconnect

from pycampus.domain import Room
from pycampus.protocol import Dispatcher
from pycampus.transport import ConnectionManager


def create_app(room: Room | None = None) -> FastAPI:
    """Build an app around a Room. Tests pass their own Room; production uses a fresh one."""
    room = room or Room()
    dispatcher = Dispatcher(room)
    manager = ConnectionManager(in_room=lambda cid: cid in {p.id for p in room.players})

    app = FastAPI(title="Py Campus")
    app.state.room = room
    app.state.manager = manager

    @app.get("/health")
    def health() -> dict:
        return {"ok": True, **room.lobby_status().to_dict()}

    @app.websocket("/ws")
    async def classroom(ws: WebSocket) -> None:
        await ws.accept()
        conn_id = uuid4().hex[:8]
        manager.add(conn_id, ws)
        try:
            await manager.deliver(conn_id, dispatcher.on_connect())
            while True:
                frame = await ws.receive()
                if frame["type"] == "websocket.disconnect":
                    break
                raw = frame.get("text") or frame.get("bytes") or b""
                await manager.deliver(conn_id, dispatcher.dispatch(conn_id, raw))
        except WebSocketDisconnect:
            pass
        finally:
            manager.remove(conn_id)
            await manager.deliver(conn_id, dispatcher.on_disconnect(conn_id))

    return app


app = create_app()

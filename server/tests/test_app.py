"""End-to-end: real FastAPI app, real WebSocket frames, through TestClient."""

from contextlib import ExitStack
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from pycampus.app import create_app
from pycampus.settings import Settings

NO_BUILD = Settings(web_dist=Path("/nonexistent"))


@pytest.fixture
def client():
    with TestClient(create_app(settings=NO_BUILD)) as c:
        yield c


def connect(client, stack):
    ws = stack.enter_context(client.websocket_connect("/ws"))
    assert ws.receive_json()["type"] == "lobby"
    return ws


def join(ws, name, role="student"):
    ws.send_json({"type": "join", "name": name, "role": role})
    welcome = ws.receive_json()
    assert welcome["type"] == "welcome"
    assert ws.receive_json()["type"] == "lobby"
    return welcome


def test_health(client):
    assert client.get("/health").json() == {"ok": True, "connections": 0, "player_count": 0, "professor_taken": False, "full": False}


def test_first_message_is_lobby_status(client):
    with client.websocket_connect("/ws") as ws:
        assert ws.receive_json() == {"type": "lobby", "player_count": 0, "professor_taken": False, "full": False}


def test_join_move_chat_between_two_browsers(client):
    with ExitStack() as stack:
        prof = connect(client, stack)
        welcome = join(prof, "Prof", "professor")
        assert welcome["room"]["players"][0]["role"] == "professor"

        ana = connect(client, stack)
        ana_id = join(ana, "Ana")["you"]
        assert prof.receive_json()["type"] == "player_joined"
        assert prof.receive_json()["player_count"] == 2      # lobby update

        ana.send_json({"type": "move", "position": {"x": 1, "z": 2}})
        moved = prof.receive_json()
        assert moved == {"type": "player_moved", "player_id": ana_id,
                         "position": {"x": 1.0, "y": 0.0, "z": 2.0, "ry": 0.0}}

        ana.send_json({"type": "chat", "text": "hi"})
        assert ana.receive_json()["text"] == "hi"             # chat comes back to the sender too
        assert prof.receive_json()["text"] == "hi"


def test_join_screen_sees_professor_taken(client):
    with ExitStack() as stack:
        prof = connect(client, stack)
        lobby = connect(client, stack)                        # still on the join screen
        join(prof, "Prof", "professor")
        assert lobby.receive_json() == {"type": "lobby", "player_count": 1, "professor_taken": True, "full": False}

        lobby.send_json({"type": "join", "name": "Bob", "role": "professor"})
        assert lobby.receive_json()["code"] == "professor_taken"


def test_bad_message_gets_error_and_connection_stays_open(client):
    with client.websocket_connect("/ws") as ws:
        ws.receive_json()
        ws.send_text("{not json")
        assert ws.receive_json()["code"] == "bad_message"
        ws.send_bytes(b'{"type":"jump"}')
        assert ws.receive_json()["code"] == "not_in_room"


def test_leaving_tells_others_and_frees_professor(client):
    with ExitStack() as stack:
        ana = connect(client, stack)
        join(ana, "Ana")
        with client.websocket_connect("/ws") as prof:
            prof.receive_json()
            prof_id = join(prof, "Prof", "professor")["you"]
            for _ in range(4):  # player_joined, board_changed (warm-up question), spotlight_changed, lobby
                ana.receive_json()
        assert ana.receive_json() == {"type": "player_left", "player_id": prof_id}
        assert ana.receive_json()["professor_taken"] is False


def test_room_resets_when_everyone_leaves(client):
    with client.websocket_connect("/ws") as ws:
        ws.receive_json()
        join(ws, "Ana")
        ws.send_json({"type": "chat", "text": "hello"})
        ws.receive_json()
    with client.websocket_connect("/ws") as ws:
        ws.receive_json()
        assert join(ws, "Bo")["room"]["chat"] == []


def test_serves_the_classroom_page_and_bevo(client):
    page = client.get("/")
    assert page.status_code == 200 and "new WebSocket" in page.text
    assert "export const BEVOS" in client.get("/bevo.js").text
    assert client.get("/server.js").status_code == 404     # only the listed files are served

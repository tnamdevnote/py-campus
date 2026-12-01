"""The production pieces: serving the built React app, the Origin check,
the connection cap and the rate limit."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from pycampus.app import CLOSE_POLICY, CLOSE_TRY_LATER, create_app
from pycampus.settings import Settings
from pycampus.transport import TokenBucket, origin_allowed

NO_BUILD = Path("/nonexistent")


# ---------------------------------------------------------------- pages

def test_built_react_app_is_served_at_root_and_classic_moves(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<div id=root></div>")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)")
    with TestClient(create_app(settings=Settings(web_dist=tmp_path))) as c:
        assert c.get("/").text == "<div id=root></div>"
        assert c.get("/assets/app.js").text == "console.log(1)"
        assert "new WebSocket" in c.get("/classic").text
        assert c.get("/health").json()["ok"] is True
        assert c.get("/server.js").status_code == 404


# ---------------------------------------------------------------- origin

@pytest.mark.parametrize("origin, host, allowed, ok", [
    (None, "x.com", frozenset(), True),                                  # not a browser
    ("https://py.onrender.com", "py.onrender.com", frozenset(), True),   # same site
    ("http://localhost:5173", "localhost:8000", frozenset(), True),      # Vite dev server
    ("https://evil.example", "py.onrender.com", frozenset(), False),
    ("https://py.onrender.com", "py.onrender.com", frozenset({"https://py.onrender.com"}), True),
    ("http://localhost:5173", "py.onrender.com", frozenset({"https://py.onrender.com"}), False),
])
def test_origin_allowed(origin, host, allowed, ok):
    assert origin_allowed(origin, host, allowed) is ok


def test_other_sites_are_refused():
    with TestClient(create_app(settings=Settings(web_dist=NO_BUILD))) as c:
        with pytest.raises(WebSocketDisconnect) as e:
            with c.websocket_connect("/ws", headers={"origin": "https://evil.example"}) as ws:
                ws.receive_json()
        assert e.value.code == CLOSE_POLICY


# ---------------------------------------------------------------- connection cap

def test_connection_cap():
    settings = Settings(max_connections=2, web_dist=NO_BUILD)
    with TestClient(create_app(settings=settings)) as c:
        with c.websocket_connect("/ws") as a, c.websocket_connect("/ws") as b:
            a.receive_json(); b.receive_json()
            with c.websocket_connect("/ws") as third:
                with pytest.raises(WebSocketDisconnect) as e:
                    third.receive_json()
                assert e.value.code == CLOSE_TRY_LATER
        with c.websocket_connect("/ws") as again:            # room for more once they left
            assert again.receive_json()["type"] == "lobby"


# ---------------------------------------------------------------- rate limit

class FakeClock:
    def __init__(self): self.now = 0.0
    def __call__(self): return self.now


def test_token_bucket_allows_bursts_then_refills():
    clock = FakeClock()
    bucket = TokenBucket(rate=10, burst=3, clock=clock)
    assert [bucket.allow() for _ in range(4)] == [True, True, True, False]
    clock.now += 0.1                     # one token back after 1/10 s
    assert bucket.allow() is True
    assert bucket.allow() is False


def test_flooding_messages_are_dropped():
    settings = Settings(rate_per_sec=0.001, rate_burst=3, web_dist=NO_BUILD)
    with TestClient(create_app(settings=settings)) as c, c.websocket_connect("/ws") as ws:
        ws.receive_json()
        for _ in range(6):
            ws.send_text("{nope")
        replies = [ws.receive_json()["code"] for _ in range(3)]
        assert replies == ["bad_message"] * 3
        assert c.get("/health").json()["connections"] == 1   # still connected, just ignored


def test_settings_from_env(tmp_path):
    s = Settings.from_env({
        "PYCAMPUS_ALLOWED_ORIGINS": "https://a.com/, https://b.com",
        "PYCAMPUS_MAX_CONNECTIONS": "5",
        "PYCAMPUS_WEB_DIST": str(tmp_path),
    })
    assert s.allowed_origins == {"https://a.com", "https://b.com"}
    assert s.max_connections == 5
    assert s.web_dist == tmp_path

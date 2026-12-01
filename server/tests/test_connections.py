import asyncio
import json

from pycampus.protocol import Audience, Error, Outgoing, PlayerJumped
from pycampus.transport import ConnectionManager


class FakeSocket:
    def __init__(self, broken=False):
        self.sent = []
        self.broken = broken

    async def send_text(self, data):
        if self.broken:
            raise RuntimeError("socket closed")
        self.sent.append(json.loads(data))


def setup(in_room=("a", "b")):
    manager = ConnectionManager(in_room=lambda cid: cid in in_room)
    socks = {cid: FakeSocket() for cid in ("a", "b", "lobby")}
    for cid, s in socks.items():
        manager.add(cid, s)
    return manager, socks


def deliver(manager, sender, *outs):
    asyncio.run(manager.deliver(sender, outs))


def got(socks):
    return {cid: len(s.sent) for cid, s in socks.items()}


MSG = PlayerJumped(player_id="a")


def test_sender_only():
    m, socks = setup()
    deliver(m, "a", Outgoing(Error(code="x"), Audience.SENDER))
    assert got(socks) == {"a": 1, "b": 0, "lobby": 0}
    assert socks["a"].sent[0] == {"type": "error", "code": "x", "message": ""}


def test_others_skips_sender_and_lobby():
    m, socks = setup()
    deliver(m, "a", Outgoing(MSG, Audience.OTHERS))
    assert got(socks) == {"a": 0, "b": 1, "lobby": 0}


def test_everyone_means_everyone_in_the_room():
    m, socks = setup()
    deliver(m, "a", Outgoing(MSG, Audience.EVERYONE))
    assert got(socks) == {"a": 1, "b": 1, "lobby": 0}


def test_connected_includes_the_join_screen():
    m, socks = setup()
    deliver(m, "a", Outgoing(MSG, Audience.CONNECTED))
    assert got(socks) == {"a": 1, "b": 1, "lobby": 1}


def test_removed_connection_gets_nothing():
    m, socks = setup()
    m.remove("b")
    deliver(m, "a", Outgoing(MSG, Audience.EVERYONE))
    assert got(socks) == {"a": 1, "b": 0, "lobby": 0}
    assert len(m) == 2


def test_one_broken_socket_does_not_stop_the_rest():
    m, socks = setup()
    m.add("a", FakeSocket(broken=True))
    deliver(m, "a", Outgoing(MSG, Audience.EVERYONE))
    assert socks["b"].sent == [{"type": "player_jumped", "player_id": "a"}]

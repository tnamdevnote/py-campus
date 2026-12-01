"""ConnectionManager: keeps track of open WebSockets and delivers messages.

The Dispatcher decides *what* to send and to *whom* (an Audience). This class
does the actual sending. It doesn't know any classroom rules: it only asks
"is this connection in the room?" so it can tell EVERYONE (people in the room)
apart from CONNECTED (also people still on the join screen).
"""

import asyncio
import logging
from collections.abc import Callable, Iterable
from typing import Protocol

from pycampus.protocol import Audience, Outgoing

log = logging.getLogger(__name__)


class Connection(Protocol):
    """Anything we can send text to. A FastAPI WebSocket fits, and so does a
    fake in the tests. (A Protocol is Python's version of an interface: any
    class with a matching send_text method counts, no inheritance needed.)"""

    async def send_text(self, data: str) -> None: ...


class ConnectionManager:
    def __init__(self, in_room: Callable[[str], bool]) -> None:
        self._connections: dict[str, Connection] = {}
        self._in_room = in_room

    def add(self, conn_id: str, connection: Connection) -> None:
        self._connections[conn_id] = connection

    def remove(self, conn_id: str) -> None:
        self._connections.pop(conn_id, None)

    def __len__(self) -> int:
        return len(self._connections)

    async def deliver(self, sender_id: str, outgoing: Iterable[Outgoing]) -> None:
        """Send each message to its audience, in order."""
        for out in outgoing:
            text = out.message.to_json()   # serialize once, send to many
            targets = self._recipients(sender_id, out.to)
            await asyncio.gather(*(self._send(cid, text) for cid in targets))

    def _recipients(self, sender_id: str, audience: Audience) -> list[str]:
        ids = list(self._connections)
        if audience is Audience.SENDER:
            return [sender_id] if sender_id in self._connections else []
        if audience is Audience.CONNECTED:
            return ids
        in_room = [cid for cid in ids if self._in_room(cid)]
        if audience is Audience.OTHERS:
            return [cid for cid in in_room if cid != sender_id]
        return in_room   # EVERYONE

    async def _send(self, conn_id: str, text: str) -> None:
        connection = self._connections.get(conn_id)
        if connection is None:
            return
        try:
            await connection.send_text(text)
        except Exception:   # a closed socket shouldn't stop everyone else's messages
            log.debug("send to %s failed", conn_id, exc_info=True)

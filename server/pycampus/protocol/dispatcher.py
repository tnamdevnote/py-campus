"""The Dispatcher: turns raw JSON from a browser into calls on the Room.

It does only the steps that are the same for every message:
parse -> handle() -> catch errors. It has no game logic of its own, and it does
no network I/O: it returns Outgoing messages and the server layer sends them.
That keeps it easy to test without a running server.
"""

from pydantic import ValidationError

from pycampus.domain import DomainError, Room

from .client_messages import lobby, parse_client_message
from .outgoing import Audience, Outgoing
from .server_messages import Error, PlayerLeft


class Dispatcher:
    MAX_MESSAGE_BYTES = 64 * 1024

    def __init__(self, room: Room) -> None:
        self._room = room

    def on_connect(self) -> list[Outgoing]:
        """A socket just opened: tell it whether the room is full and if there's a professor."""
        status = lobby(self._room)
        return [Outgoing(status.message, Audience.SENDER)]

    def dispatch(self, sender_id: str, raw: str | bytes) -> list[Outgoing]:
        if len(raw) > self.MAX_MESSAGE_BYTES:
            return [self._error("too_large", "message is too large")]
        try:
            msg = parse_client_message(raw)
        except ValidationError as e:
            first = e.errors()[0]
            where = ".".join(str(part) for part in first["loc"])
            return [self._error("bad_message", f"{where}: {first['msg']}" if where else first["msg"])]
        try:
            return msg.handle(self._room, sender_id)   # polymorphism: each message does its own thing
        except DomainError as e:                      # SeatTaken, NotAllowed, RoomFull, ...
            return [self._error(e.code, str(e))]

    def on_disconnect(self, sender_id: str) -> list[Outgoing]:
        """A socket closed (tab closed, Wi-Fi dropped). There's no message for this."""
        player = self._room.leave(sender_id)
        if player is None:          # they never joined, so nobody needs to know
            return []
        return [Outgoing(PlayerLeft(player_id=sender_id), Audience.OTHERS), lobby(self._room)]

    @staticmethod
    def _error(code: str, message: str) -> Outgoing:
        return Outgoing(Error(code=code, message=message), Audience.SENDER)

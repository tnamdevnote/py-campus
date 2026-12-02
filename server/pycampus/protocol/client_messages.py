"""Messages browsers send to the server.

OOP ideas here:
- Abstraction + inheritance: every message extends the abstract ClientMessage.
- Polymorphism (Command pattern): each message class implements its own
  handle(). The Dispatcher calls msg.handle(room, sender_id) the same way for
  all of them, so there's no if/elif on the message type anywhere.

Pydantic checks the shape of the JSON (field names, types, sizes) before
handle() runs. Room then checks the classroom rules.
"""

from abc import abstractmethod
from typing import Annotated, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

from pycampus.domain import CodeContent, Player, Position, Room

from .outgoing import Audience, Outgoing
from .server_messages import (
    BoardChanged, ChatPosted, CodeChanged, HandChanged, LobbyStatus, PlayerJoined, PlayerJumped,
    PlayerMoved, SeatChanged, SpotlightChanged, Welcome,
)

Finite = Annotated[float, Field(allow_inf_nan=False)]


def lobby(room: Room) -> Outgoing:
    """The current LobbyStatus, for every connection (including the join screen)."""
    return Outgoing(LobbyStatus(**room.lobby_status().to_dict()), Audience.CONNECTED)


class ClientMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")   # unknown fields are an error

    @abstractmethod
    def handle(self, room: Room, sender_id: str) -> list[Outgoing]:
        """Apply this request to the room and say what to send to whom."""

    @staticmethod
    def _sender(room: Room, sender_id: str) -> Player:
        return room.get(sender_id)   # raises NotInRoom before Join


# ------------------------------------------------------------------ lobby

class Join(ClientMessage):
    type: Literal["join"]
    name: str = Field(max_length=64)
    role: Literal["student", "professor"]

    def handle(self, room, sender_id):
        player = room.join(self.name, self.role, player_id=sender_id)
        out = [
            Outgoing(Welcome(you=player.id, room=room.snapshot()), Audience.SENDER),
            Outgoing(PlayerJoined(player=player.to_dict()), Audience.OTHERS),
        ]
        if player.is_professor():
            # The professor's arrival put a new question on the board.
            out.append(Outgoing(BoardChanged(content=room.whiteboard.content.to_dict()), Audience.OTHERS))
            out.append(Outgoing(SpotlightChanged(student_id=None), Audience.OTHERS))
        return out + [lobby(room)]


# ------------------------------------------------------------------ moving

class PositionIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    x: Finite
    y: Finite = 0.0
    z: Finite
    ry: Finite = 0.0


class Move(ClientMessage):
    type: Literal["move"]
    position: PositionIn

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        was_seated = player.seat_index is not None
        p = self.position
        pos = room.move(player, Position(p.x, p.y, p.z, p.ry))
        out = [Outgoing(PlayerMoved(player_id=player.id, position=pos.to_dict()), Audience.OTHERS)]
        if was_seated:
            out.append(Outgoing(SeatChanged(player_id=player.id, seat=None), Audience.EVERYONE))
        return out


class Jump(ClientMessage):
    type: Literal["jump"]

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.jump(player)
        return [Outgoing(PlayerJumped(player_id=player.id), Audience.OTHERS)]


# ------------------------------------------------------------------ seats and hands

class Sit(ClientMessage):
    type: Literal["sit"]
    seat_index: int

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.sit(player, self.seat_index)
        return [Outgoing(SeatChanged(player_id=player.id, seat=self.seat_index), Audience.EVERYONE)]


class Stand(ClientMessage):
    type: Literal["stand"]

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.stand(player)
        return [Outgoing(SeatChanged(player_id=player.id, seat=None), Audience.EVERYONE)]


class RaiseHand(ClientMessage):
    type: Literal["raise_hand"]
    up: bool

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.raise_hand(player, self.up)
        return [Outgoing(HandChanged(player_id=player.id, up=self.up), Audience.EVERYONE)]


# ------------------------------------------------------------------ chat and code

class SendChat(ClientMessage):
    type: Literal["chat"]
    text: str = Field(max_length=1000)   # Chat itself enforces the real limit (200)

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        msg = room.post_chat(player, self.text)
        return [Outgoing(ChatPosted(player_id=player.id, text=msg.text, sent_at=msg.sent_at), Audience.EVERYONE)]


class UpdateCode(ClientMessage):
    type: Literal["code"]
    code: str = Field(max_length=20_000)
    output: str = Field(default="", max_length=20_000)
    error: bool = False

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.update_code(player, self.code, self.output, self.error)
        changed = CodeChanged(player_id=player.id, code=self.code, output=self.output, error=self.error)
        return [Outgoing(changed, Audience.OTHERS)]


# ------------------------------------------------------------------ whiteboard

class CodeContentIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal["code"]
    code: str = Field(max_length=20_000)
    output: str = Field(default="", max_length=20_000)

    def to_domain(self) -> CodeContent:
        return CodeContent(self.code, self.output)


# Free drawing later: add DrawingContentIn here with kind: Literal["drawing"].
BoardContentIn = Annotated[Union[CodeContentIn], Field(discriminator="kind")]


class WriteBoard(ClientMessage):
    type: Literal["board"]
    content: BoardContentIn

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        content = self.content.to_domain()
        room.write_board(player, content)
        return [Outgoing(BoardChanged(content=content.to_dict()), Audience.EVERYONE)]


class Spotlight(ClientMessage):
    type: Literal["spotlight"]
    student_id: str | None

    def handle(self, room, sender_id):
        player = self._sender(room, sender_id)
        room.spotlight(player, self.student_id)
        return [Outgoing(SpotlightChanged(student_id=self.student_id), Audience.EVERYONE)]


# ------------------------------------------------------------------ parsing

AnyClientMessage = Annotated[
    Union[Join, Move, Jump, Sit, Stand, RaiseHand, SendChat, UpdateCode, WriteBoard, Spotlight],
    Field(discriminator="type"),
]
_parser = TypeAdapter(AnyClientMessage)


def parse_client_message(raw: str | bytes) -> ClientMessage:
    """JSON text -> the right ClientMessage subclass. Raises pydantic.ValidationError."""
    return _parser.validate_json(raw)

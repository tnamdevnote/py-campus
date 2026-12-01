"""Messages the server sends to browsers.

Each is a Pydantic model, so model_dump_json() turns it into the JSON the
browser reads. The type field tells the browser which message it got.
"""

from typing import Literal

from pydantic import BaseModel


class ServerMessage(BaseModel):
    type: str

    def to_json(self) -> str:
        return self.model_dump_json()


class LobbyStatus(ServerMessage):
    """Sent as soon as a socket opens, and whenever it changes, so the join
    screen can grey out Professor and show "full"."""

    type: Literal["lobby"] = "lobby"
    player_count: int
    professor_taken: bool
    full: bool


class Welcome(ServerMessage):
    """Sent only to the person who just joined: who they are, and the whole room."""

    type: Literal["welcome"] = "welcome"
    you: str
    room: dict


class Error(ServerMessage):
    type: Literal["error"] = "error"
    code: str
    message: str = ""


class PlayerJoined(ServerMessage):
    type: Literal["player_joined"] = "player_joined"
    player: dict


class PlayerLeft(ServerMessage):
    type: Literal["player_left"] = "player_left"
    player_id: str


class PlayerMoved(ServerMessage):
    type: Literal["player_moved"] = "player_moved"
    player_id: str
    position: dict


class PlayerJumped(ServerMessage):
    type: Literal["player_jumped"] = "player_jumped"
    player_id: str


class SeatChanged(ServerMessage):
    type: Literal["seat_changed"] = "seat_changed"
    player_id: str
    seat: int | None


class HandChanged(ServerMessage):
    type: Literal["hand_changed"] = "hand_changed"
    player_id: str
    up: bool


class ChatPosted(ServerMessage):
    type: Literal["chat_posted"] = "chat_posted"
    player_id: str
    text: str
    sent_at: float


class CodeChanged(ServerMessage):
    type: Literal["code_changed"] = "code_changed"
    player_id: str
    code: str
    output: str
    error: bool = False


class BoardChanged(ServerMessage):
    type: Literal["board_changed"] = "board_changed"
    content: dict


class SpotlightChanged(ServerMessage):
    type: Literal["spotlight_changed"] = "spotlight_changed"
    student_id: str | None

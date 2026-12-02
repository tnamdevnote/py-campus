"""The one classroom.

OOP ideas here:
- Composition: a Room is built from 24 Seats, a Whiteboard and a Chat, and it
  creates and removes its Players. They don't exist outside the room.
- Encapsulation: _players and _seats are private. Every change goes through a
  method that checks the rules first, so "max 25 people", "one professor" and
  "one person per seat" can't be skipped.
- Coordinator: Room decides what is allowed (it can see everyone). Player,
  Seat, Whiteboard and Chat each update their own state.

Room never touches sockets or JSON. The server layer calls these methods and
broadcasts the results.
"""

import random
from dataclasses import dataclass

from .actions import Action
from .avatar import Avatar
from .board import BoardContent, CodeContent, Whiteboard
from .chat import Chat, ChatMessage
from .errors import (
    AlreadyJoined, InvalidName, InvalidSeat, InvalidSpotlight, NotAllowed, NotInRoom, ProfessorTaken, RoomFull,
)
from .player import Player
from .position import Position
from .questions import random_question
from .roles import make_role
from .seat import Seat


@dataclass(frozen=True)
class Bounds:
    """The walkable floor, in the same units as the 3D client."""

    min_x: float = -5.0
    max_x: float = 5.0
    min_z: float = -6.1
    max_z: float = 6.0

    def clamp(self, pos: Position) -> Position:
        return Position(
            min(max(pos.x, self.min_x), self.max_x),
            pos.y,
            min(max(pos.z, self.min_z), self.max_z),
            pos.ry,
        )


@dataclass(frozen=True)
class LobbyStatus:
    """What the join screen needs before someone enters."""

    player_count: int
    professor_taken: bool
    full: bool

    def to_dict(self) -> dict:
        return {"player_count": self.player_count, "professor_taken": self.professor_taken, "full": self.full}


def default_seats() -> list[Seat]:
    """24 seats, like the real classroom: 3 rows of 4 tables, 2 chairs per table.

    Front row left to right first (0-7), then the middle row (8-15), then the back (16-23). Chairs sit
    0.6 m behind their table. Must match SEATS in web/src/scene/layout.js.
    """
    seats = []
    for z in (-2.6, 0.0, 2.6):
        for table_x in (-2.85, -0.95, 0.95, 2.85):
            for dx in (-0.47, 0.47):
                seats.append(Seat(len(seats), Position(round(table_x + dx, 2), 0.0, round(z + 0.6, 2), 3.14159)))
    return seats


class Room:
    SEAT_COUNT = 24
    MAX_PLAYERS = SEAT_COUNT + 1  # every student gets a chair, plus the professor
    MAX_NAME = 16
    SPAWN = Position(4.55, 0.0, -5.4, 0.0)  # at the door; must match SPAWN in layout.js

    def __init__(self, bounds: Bounds | None = None, rng: random.Random | None = None) -> None:
        self.bounds = bounds or Bounds()
        self._rng = rng or random.Random()
        self._reset()

    # ---------------------------------------------------------------- lobby

    def join(self, name: str, role_name: str, player_id: str | None = None) -> Player:
        """Add a person. Raises RoomFull, ProfessorTaken, InvalidName, UnknownRole
        or AlreadyJoined.

        The server passes its connection id as player_id, so one WebSocket
        connection is one player.
        """
        if player_id is not None and player_id in self._players:
            raise AlreadyJoined("you are already in the room")
        name = name.strip()
        if not name or len(name) > self.MAX_NAME:
            raise InvalidName(f"names are 1 to {self.MAX_NAME} characters")
        role = make_role(role_name)
        if self.is_full():
            raise RoomFull(f"the classroom is full ({self.MAX_PLAYERS} people)")
        if role.name == "professor" and self._professor() is not None:
            raise ProfessorTaken("there is already a professor")
        in_use = {p.avatar.variant for p in self._players.values()}
        player = Player(name, role, avatar=Avatar.random(avoid=in_use), position=self.SPAWN, player_id=player_id)
        self._players[player.id] = player
        if player.is_professor():
            # A new session: the professor walks in and a warm-up question goes up.
            self._whiteboard.write(CodeContent(random_question(self._rng)))
            self._whiteboard.spotlight(None)
        return player

    def leave(self, player_id: str) -> Player | None:
        """Remove a person. Resets the whole room when the last one leaves."""
        player = self._players.pop(player_id, None)
        if player is None:
            return None
        self._free_seat(player)
        if self._whiteboard.spotlight_id == player_id:
            self._whiteboard.spotlight(None)
        if not self._players:
            self._reset()
        return player

    def lobby_status(self) -> LobbyStatus:
        return LobbyStatus(len(self._players), self._professor() is not None, self.is_full())

    # ------------------------------------------------------------- actions

    def move(self, player: Player, position: Position) -> Position:
        """Move inside the walls. Walking away from a seat stands you up."""
        self._require(player, Action.MOVE)
        self._free_seat(player)
        clamped = self.bounds.clamp(position)
        player.move_to(clamped)
        return clamped

    def jump(self, player: Player) -> None:
        self._require(player, Action.JUMP)

    def sit(self, player: Player, seat_index: int) -> Seat:
        self._require(player, Action.SIT)
        if not 0 <= seat_index < len(self._seats):
            raise InvalidSeat(f"seat {seat_index} does not exist")
        seat = self._seats[seat_index]
        seat.sit(player)                      # raises SeatTaken
        if player.seat_index not in (None, seat_index):
            self._seats[player.seat_index].stand()
        player.take_seat(seat_index)
        player.move_to(seat.position)
        return seat

    def stand(self, player: Player) -> None:
        self._require(player, Action.SIT)
        self._free_seat(player)

    def raise_hand(self, player: Player, up: bool) -> None:
        self._require(player, Action.RAISE_HAND)
        player.set_hand(up)

    def post_chat(self, player: Player, text: str) -> ChatMessage:
        self._require(player, Action.CHAT)
        return self._chat.post(player.id, text)

    def update_code(self, player: Player, code: str, output: str = "", error: bool = False) -> None:
        self._require(player, Action.WRITE_CODE)
        player.code_pad.update(code, output, error)

    def write_board(self, player: Player, content: BoardContent) -> None:
        self._require(player, Action.WRITE_BOARD)
        self._whiteboard.write(content)

    def spotlight(self, player: Player, student_id: str | None) -> None:
        """Show a student's code pad on the board, or clear it with None."""
        self._require(player, Action.SPOTLIGHT)
        if student_id is not None:
            target = self._players.get(student_id)
            if target is None or target.is_professor():
                raise InvalidSpotlight("you can only spotlight a student in the room")
        self._whiteboard.spotlight(student_id)

    # ---------------------------------------------------------- read-only

    def get(self, player_id: str) -> Player:
        try:
            return self._players[player_id]
        except KeyError:
            raise NotInRoom(f"no player {player_id!r}") from None

    @property
    def players(self) -> list[Player]:
        return list(self._players.values())

    @property
    def seats(self) -> list[Seat]:
        return list(self._seats)

    @property
    def whiteboard(self) -> Whiteboard:
        return self._whiteboard

    @property
    def chat(self) -> Chat:
        return self._chat

    def is_full(self) -> bool:
        return len(self._players) >= self.MAX_PLAYERS

    def is_empty(self) -> bool:
        return not self._players

    def snapshot(self) -> dict:
        """Everything a newcomer needs to draw the room as it is right now."""
        return {
            "players": [p.to_dict() for p in self._players.values()],
            "panes": {p.id: p.code_pad.to_dict() for p in self._players.values()},
            "seats": [s.to_dict() for s in self._seats],
            "whiteboard": self._whiteboard.to_dict(),
            "chat": [m.to_dict() for m in self._chat.recent()],
        }

    # ------------------------------------------------------------ private

    def _require(self, player: Player, action: Action) -> None:
        """The one permission check every action goes through."""
        if self._players.get(player.id) is not player:
            raise NotInRoom(f"{player.name} is not in the room")
        if not player.can(action):
            raise NotAllowed(f"a {player.role.name} can't {action.value.replace('_', ' ')}")

    def _professor(self) -> Player | None:
        return next((p for p in self._players.values() if p.is_professor()), None)

    def _free_seat(self, player: Player) -> None:
        if player.seat_index is not None:
            self._seats[player.seat_index].stand()
            player.leave_seat()

    def _reset(self) -> None:
        self._players: dict[str, Player] = {}
        self._seats: list[Seat] = default_seats()
        self._whiteboard = Whiteboard()
        self._chat = Chat()

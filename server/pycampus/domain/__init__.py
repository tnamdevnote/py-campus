"""Classroom rules as plain Python classes. No FastAPI, no sockets."""

from .actions import Action
from .avatar import BEVO_VARIANTS, Avatar
from .board import BoardContent, CodeContent, Whiteboard
from .chat import Chat, ChatMessage
from .code_pad import CodePad
from .errors import (
    AlreadyJoined, BoardTooLong, CodeTooLong, DomainError, InvalidChat, InvalidName, InvalidSeat,
    InvalidSpotlight, NotAllowed, NotInRoom, ProfessorTaken, RoomFull, SeatTaken, UnknownRole,
)
from .player import Player
from .position import Position
from .roles import Professor, Role, Student, make_role
from .room import Bounds, LobbyStatus, Room
from .seat import Seat

__all__ = [
    "AlreadyJoined", "Action", "Avatar", "BEVO_VARIANTS", "BoardContent", "BoardTooLong", "Bounds", "Chat",
    "ChatMessage", "CodeContent", "CodePad", "CodeTooLong", "DomainError", "InvalidChat",
    "InvalidName", "InvalidSeat", "InvalidSpotlight", "LobbyStatus", "NotAllowed", "NotInRoom",
    "Player", "Position", "Professor", "ProfessorTaken", "Role", "Room", "RoomFull", "Seat",
    "SeatTaken", "Student", "UnknownRole", "Whiteboard", "make_role",
]

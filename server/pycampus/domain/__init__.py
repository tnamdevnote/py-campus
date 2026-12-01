"""Classroom rules as plain Python classes. No FastAPI, no sockets."""

from .actions import Action
from .avatar import BEVO_VARIANTS, Avatar
from .code_pad import CodePad
from .errors import CodeTooLong, DomainError, SeatTaken, UnknownRole
from .player import Player
from .position import Position
from .roles import Professor, Role, Student, make_role
from .seat import Seat

__all__ = [
    "Action", "Avatar", "BEVO_VARIANTS", "CodePad", "CodeTooLong", "DomainError",
    "Player", "Position", "Professor", "Role", "Seat", "SeatTaken", "Student",
    "UnknownRole", "make_role",
]

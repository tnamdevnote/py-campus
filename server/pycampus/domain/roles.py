"""Roles decide what a player is allowed to do.

OOP ideas here:
- Abstraction: Role is an abstract base class. You can't create a plain Role.
- Inheritance: Student and Professor extend Role.
- Polymorphism: code calls role.can(action) without checking which role it is.
  Each subclass answers through its own allowed_actions().
"""

from abc import ABC, abstractmethod

from .actions import Action
from .errors import UnknownRole

# Things everyone in the room can do.
_EVERYONE = frozenset({Action.MOVE, Action.JUMP, Action.CHAT, Action.WRITE_CODE})


class Role(ABC):
    """What kind of person a player is, and what that lets them do."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Short name sent to the browser, e.g. "student"."""

    @abstractmethod
    def allowed_actions(self) -> frozenset[Action]:
        """Every Action this role may perform."""

    def can(self, action: Action) -> bool:
        return action in self.allowed_actions()

    def __eq__(self, other: object) -> bool:
        return type(self) is type(other)

    def __hash__(self) -> int:
        return hash(type(self))

    def __repr__(self) -> str:
        return f"{type(self).__name__}()"


class Student(Role):
    @property
    def name(self) -> str:
        return "student"

    def allowed_actions(self) -> frozenset[Action]:
        return _EVERYONE | {Action.SIT, Action.RAISE_HAND}


class Professor(Role):
    @property
    def name(self) -> str:
        return "professor"

    def allowed_actions(self) -> frozenset[Action]:
        return _EVERYONE | {Action.WRITE_BOARD, Action.SPOTLIGHT}


_ROLES: dict[str, type[Role]] = {"student": Student, "professor": Professor}


def make_role(name: str) -> Role:
    """Build a Role from the name the browser sends ("student" or "professor")."""
    try:
        return _ROLES[name]()
    except KeyError:
        raise UnknownRole(f"unknown role: {name!r}") from None

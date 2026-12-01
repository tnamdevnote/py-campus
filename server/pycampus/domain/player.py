"""A person in the classroom.

Player holds its own state and changes it through small methods
(move_to, take_seat, ...). Rules that involve other people or objects, such as
"is that seat free?", live in Room and Seat instead.
"""

from uuid import uuid4

from .actions import Action
from .avatar import Avatar
from .code_pad import CodePad
from .position import Position
from .roles import Professor, Role


class Player:
    def __init__(
        self,
        name: str,
        role: Role,
        *,
        avatar: Avatar | None = None,
        position: Position | None = None,
        player_id: str | None = None,
    ) -> None:
        self.id = player_id or uuid4().hex[:8]
        self.name = name
        self._role = role  # composition: a Player has-a Role
        self.avatar = avatar or Avatar.random()
        self.position = position or Position()
        self.seat_index: int | None = None
        self.hand_raised = False
        self.code_pad = CodePad()

    # ---- questions ----

    @property
    def role(self) -> Role:
        """Read-only view of the role. It can't be swapped from outside."""
        return self._role

    def can(self, action: Action) -> bool:
        """Polymorphism: the role answers, Student and Professor differently."""
        return self._role.can(action)

    def is_professor(self) -> bool:
        return isinstance(self._role, Professor)

    @property
    def is_seated(self) -> bool:
        return self.seat_index is not None

    # ---- changes to the player's own state ----

    def move_to(self, position: Position) -> None:
        self.position = position

    def take_seat(self, seat_index: int) -> None:
        self.seat_index = seat_index

    def leave_seat(self) -> None:
        self.seat_index = None

    def set_hand(self, raised: bool) -> None:
        self.hand_raised = raised

    def to_dict(self) -> dict:
        """What every browser needs to draw this player."""
        return {
            "id": self.id,
            "name": self.name,
            "role": self._role.name,
            "avatar": self.avatar.to_dict(),
            "position": self.position.to_dict(),
            "seat": self.seat_index,
            "hand": self.hand_raised,
        }

    def __repr__(self) -> str:
        return f"Player(id={self.id!r}, name={self.name!r}, role={self._role!r})"

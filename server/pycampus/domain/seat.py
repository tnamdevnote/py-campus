from .errors import SeatTaken
from .player import Player
from .position import Position


class Seat:
    """One of the 20 chairs and tables. Holds at most one player.

    Encapsulation: the occupant is private, and the only way to change it is
    sit() and stand(), so "one person per seat" can't be broken.
    """

    def __init__(self, index: int, position: Position) -> None:
        self.index = index
        self.position = position
        self._occupant_id: str | None = None

    @property
    def occupant_id(self) -> str | None:
        return self._occupant_id

    def is_free(self) -> bool:
        return self._occupant_id is None

    def sit(self, player: Player) -> None:
        if self._occupant_id not in (None, player.id):
            raise SeatTaken(f"seat {self.index} is taken")
        self._occupant_id = player.id

    def stand(self) -> None:
        self._occupant_id = None

    def to_dict(self) -> dict:
        return {"index": self.index, "position": self.position.to_dict(), "occupant": self._occupant_id}

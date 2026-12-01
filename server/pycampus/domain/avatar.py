import random as _random
from dataclasses import dataclass

# The 15 Bevo variants the browser can draw (same order as BEVOS in bevo.js).
BEVO_VARIANTS: tuple[str, ...] = (
    "texas", "graduate", "backpacker", "cheer", "scientist",
    "aplus", "books", "cyclist", "phone", "guitar",
    "runner", "traveler", "zen", "photo", "map",
)


@dataclass(frozen=True)
class Avatar:
    """Which Bevo a player looks like.

    The server picks it, so everyone sees the same Bevo for the same person.
    Today the browser draws 15 ready-made variants, so one variant key is
    enough. Separate parts (horns, outfit, prop) can be added as more fields.
    """

    variant: str

    def __post_init__(self) -> None:
        if self.variant not in BEVO_VARIANTS:
            raise ValueError(f"unknown Bevo variant: {self.variant!r}")

    @classmethod
    def random(cls, rng: _random.Random | None = None, avoid: set[str] = frozenset()) -> "Avatar":
        """Factory method: build a random Avatar, preferring variants not in avoid."""
        free = [v for v in BEVO_VARIANTS if v not in avoid] or list(BEVO_VARIANTS)
        return cls((rng or _random).choice(free))

    @property
    def index(self) -> int:
        """Position in BEVO_VARIANTS, which is what the current client uses."""
        return BEVO_VARIANTS.index(self.variant)

    def to_dict(self) -> dict:
        return {"variant": self.variant, "index": self.index}

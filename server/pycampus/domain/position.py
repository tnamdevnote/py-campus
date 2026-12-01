from dataclasses import dataclass


@dataclass(frozen=True)
class Position:
    """Where a player stands (x, y, z) and which way they face (ry, radians).

    Frozen (a value object): moving creates a new Position instead of
    changing this one.
    """

    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    ry: float = 0.0

    def to_dict(self) -> dict:
        return {"x": self.x, "y": self.y, "z": self.z, "ry": self.ry}

"""What can be shown on the whiteboard.

OOP ideas here:
- Abstraction: BoardContent is an abstract class. The Whiteboard only knows
  this type, never a specific kind of content.
- Polymorphism + open/closed: CodeContent works today. Free drawing later is a
  new subclass (DrawingContent), and Whiteboard doesn't change.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass

from .errors import BoardTooLong


class BoardContent(ABC):
    @property
    @abstractmethod
    def kind(self) -> str:
        """Short name the browser uses to pick how to draw it."""

    @abstractmethod
    def to_dict(self) -> dict:
        """Everything the browser needs to draw this content."""


@dataclass(frozen=True)
class CodeContent(BoardContent):
    """The professor's problem or code, and its Pyodide output."""

    MAX_CHARS = 10_000

    code: str = ""
    output: str = ""

    def __post_init__(self) -> None:
        if len(self.code) > self.MAX_CHARS or len(self.output) > self.MAX_CHARS:
            raise BoardTooLong(f"board content is limited to {self.MAX_CHARS} characters")

    @property
    def kind(self) -> str:
        return "code"

    def to_dict(self) -> dict:
        return {"kind": self.kind, "code": self.code, "output": self.output}


class Whiteboard:
    """The board at the front: the professor's content, plus which student's
    code pad is spotlighted on it (or None)."""

    def __init__(self) -> None:
        self._content: BoardContent = CodeContent()
        self._spotlight_id: str | None = None

    @property
    def content(self) -> BoardContent:
        return self._content

    @property
    def spotlight_id(self) -> str | None:
        return self._spotlight_id

    def write(self, content: BoardContent) -> None:
        self._content = content

    def spotlight(self, student_id: str | None) -> None:
        self._spotlight_id = student_id

    def clear(self) -> None:
        self._content = CodeContent()
        self._spotlight_id = None

    def to_dict(self) -> dict:
        return {"content": self._content.to_dict(), "spotlight": self._spotlight_id}

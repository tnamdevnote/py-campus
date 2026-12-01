import time
from collections import deque
from dataclasses import dataclass

from .errors import InvalidChat


@dataclass(frozen=True)
class ChatMessage:
    player_id: str
    text: str
    sent_at: float

    def to_dict(self) -> dict:
        return {"player_id": self.player_id, "text": self.text, "sent_at": self.sent_at}


class Chat:
    """Global chat. Checks each message and keeps the last 50 so people who
    join late can see what was said.

    A good example of an abstract data type: from outside you only see post(),
    recent() and clear(). The deque inside is private and could be swapped.
    """

    MAX_LEN = 200
    HISTORY = 50

    def __init__(self, clock=time.time) -> None:
        self._history: deque[ChatMessage] = deque(maxlen=self.HISTORY)
        self._clock = clock

    def post(self, player_id: str, text: str) -> ChatMessage:
        text = text.strip()
        if not text:
            raise InvalidChat("chat message is empty")
        if len(text) > self.MAX_LEN:
            raise InvalidChat(f"chat messages are limited to {self.MAX_LEN} characters")
        message = ChatMessage(player_id, text, self._clock())
        self._history.append(message)
        return message

    def recent(self) -> list[ChatMessage]:
        return list(self._history)

    def clear(self) -> None:
        self._history.clear()

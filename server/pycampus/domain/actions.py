from enum import Enum


class Action(Enum):
    """Everything a person in the classroom can try to do."""

    MOVE = "move"
    JUMP = "jump"
    CHAT = "chat"
    WRITE_CODE = "write_code"
    SIT = "sit"
    RAISE_HAND = "raise_hand"
    WRITE_BOARD = "write_board"
    SPOTLIGHT = "spotlight"

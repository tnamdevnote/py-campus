"""Errors raised when a classroom rule is broken.

Every rule error inherits from DomainError, so the server can catch them all
in one place and turn them into an Error message for the browser.
"""


class DomainError(Exception):
    """Base class for every broken classroom rule."""

    code = "domain_error"


class UnknownRole(DomainError):
    code = "unknown_role"


class SeatTaken(DomainError):
    code = "seat_taken"


class CodeTooLong(DomainError):
    code = "code_too_long"


class RoomFull(DomainError):
    code = "room_full"


class ProfessorTaken(DomainError):
    code = "professor_taken"


class InvalidName(DomainError):
    code = "invalid_name"


class NotInRoom(DomainError):
    code = "not_in_room"


class NotAllowed(DomainError):
    code = "not_allowed"


class InvalidSeat(DomainError):
    code = "invalid_seat"


class InvalidChat(DomainError):
    code = "invalid_chat"


class InvalidSpotlight(DomainError):
    code = "invalid_spotlight"


class BoardTooLong(DomainError):
    code = "board_too_long"


class AlreadyJoined(DomainError):
    code = "already_joined"

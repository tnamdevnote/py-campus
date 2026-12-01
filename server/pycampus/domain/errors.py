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

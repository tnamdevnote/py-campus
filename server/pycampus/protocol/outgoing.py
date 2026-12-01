from dataclasses import dataclass
from enum import Enum

from .server_messages import ServerMessage


class Audience(Enum):
    """Who should receive a server message."""

    SENDER = "sender"          # only the connection that sent the request
    OTHERS = "others"          # everyone in the room except the sender
    EVERYONE = "everyone"      # everyone in the room
    CONNECTED = "connected"    # every open connection, including people still on the join screen


@dataclass(frozen=True)
class Outgoing:
    """A server message plus who it goes to. The server layer does the sending."""

    message: ServerMessage
    to: Audience

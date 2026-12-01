"""Who may open the classroom WebSocket.

Browsers send an Origin header saying which site the page came from. Checking
it stops another website from opening a socket to our server in a visitor's
browser. (Programs that aren't browsers can send any Origin, so this protects
visitors, not the server; the rate limit and connection cap do that.)
"""

from urllib.parse import urlsplit

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def origin_allowed(origin: str | None, host: str | None, allowed: frozenset[str]) -> bool:
    if not origin:                       # not a browser (tests, scripts)
        return True
    origin = origin.rstrip("/")
    if allowed:
        return origin in allowed
    parts = urlsplit(origin)
    if parts.netloc and parts.netloc == host:   # the page came from this same server
        return True
    return parts.hostname in LOCAL_HOSTS   # local development

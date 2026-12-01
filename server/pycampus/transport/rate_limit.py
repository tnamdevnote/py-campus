"""A token bucket: the usual way to say "about N messages a second, with
short bursts allowed".

Picture a bucket that holds `burst` tokens and refills at `rate` tokens per
second. Each message takes one token. An empty bucket means "too fast": the
message is dropped. Normal use (10 moves a second while walking, plus some
typing) never empties it; a script flooding the server does.
"""

import time
from collections.abc import Callable


class TokenBucket:
    def __init__(self, rate: float, burst: int, clock: Callable[[], float] = time.monotonic) -> None:
        self._rate = rate
        self._capacity = burst
        self._tokens = float(burst)
        self._clock = clock
        self._last = clock()

    def allow(self) -> bool:
        now = self._clock()
        self._tokens = min(self._capacity, self._tokens + (now - self._last) * self._rate)
        self._last = now
        if self._tokens >= 1:
            self._tokens -= 1
            return True
        return False

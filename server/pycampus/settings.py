"""Settings read from environment variables, so the same code runs on your
laptop and on the host. Every setting has a safe default.

  PYCAMPUS_ALLOWED_ORIGINS  comma-separated sites allowed to open /ws, e.g.
                            "https://py-campus.onrender.com". When empty, the
                            page's own site and localhost are allowed.
  PYCAMPUS_MAX_CONNECTIONS  open WebSockets at once, including people still on
                            the join screen (default 30; the room itself holds 10)
  PYCAMPUS_RATE_PER_SEC     messages one connection may send per second (default 20)
  PYCAMPUS_RATE_BURST       short bursts allowed above that (default 40)
  PYCAMPUS_WEB_DIST         the built React app (default: ../web/dist)
"""

import os
from dataclasses import dataclass, field
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parents[1]   # server/
REPO_DIR = SERVER_DIR.parent


def _origins(raw: str) -> frozenset[str]:
    return frozenset(o.strip().rstrip("/") for o in raw.split(",") if o.strip())


@dataclass(frozen=True)
class Settings:
    allowed_origins: frozenset[str] = frozenset()
    max_connections: int = 30
    rate_per_sec: float = 20.0
    rate_burst: int = 40
    web_dist: Path = field(default_factory=lambda: REPO_DIR / "web" / "dist")

    @classmethod
    def from_env(cls, env: dict[str, str] | None = None) -> "Settings":
        env = os.environ if env is None else env
        defaults = cls()
        return cls(
            allowed_origins=_origins(env.get("PYCAMPUS_ALLOWED_ORIGINS", "")),
            max_connections=int(env.get("PYCAMPUS_MAX_CONNECTIONS", defaults.max_connections)),
            rate_per_sec=float(env.get("PYCAMPUS_RATE_PER_SEC", defaults.rate_per_sec)),
            rate_burst=int(env.get("PYCAMPUS_RATE_BURST", defaults.rate_burst)),
            web_dist=Path(env.get("PYCAMPUS_WEB_DIST", defaults.web_dist)),
        )

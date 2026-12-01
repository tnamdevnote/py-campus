from .errors import CodeTooLong


class CodePad:
    """One player's Python code and its output, as plain text.

    The server never runs this code. Pyodide runs it in the browser, and the
    browser sends back both the code and what it printed.
    """

    MAX_CHARS = 10_000

    def __init__(self) -> None:
        self._code = ""
        self._output = ""

    @property
    def code(self) -> str:
        return self._code

    @property
    def output(self) -> str:
        return self._output

    def update(self, code: str, output: str = "") -> None:
        if len(code) > self.MAX_CHARS or len(output) > self.MAX_CHARS:
            raise CodeTooLong(f"code and output are limited to {self.MAX_CHARS} characters")
        self._code = code
        self._output = output

    def to_dict(self) -> dict:
        return {"code": self._code, "output": self._output}

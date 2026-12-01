import pytest

from pycampus.domain import BoardContent, BoardTooLong, Chat, CodeContent, InvalidChat, Whiteboard


def test_board_content_is_abstract():
    with pytest.raises(TypeError):
        BoardContent()


def test_code_content_is_a_board_content():
    content = CodeContent("print(1)", "1")
    assert isinstance(content, BoardContent)
    assert content.kind == "code"


def test_board_content_size_limit():
    with pytest.raises(BoardTooLong):
        CodeContent("x" * 10_001)


def test_whiteboard_accepts_any_board_content():
    """Polymorphism: a new kind of content works without changing Whiteboard."""

    class DrawingContent(BoardContent):
        kind = "drawing"

        def to_dict(self):
            return {"kind": "drawing", "strokes": []}

    board = Whiteboard()
    board.write(DrawingContent())
    assert board.to_dict()["content"] == {"kind": "drawing", "strokes": []}


def test_whiteboard_clear():
    board = Whiteboard()
    board.write(CodeContent("x"))
    board.spotlight("abc")
    board.clear()
    assert board.to_dict() == {"content": {"kind": "code", "code": "", "output": ""}, "spotlight": None}


def test_chat_post_and_recent():
    chat = Chat(clock=lambda: 100.0)
    msg = chat.post("abc", "  hello  ")
    assert msg.text == "hello" and msg.sent_at == 100.0
    assert chat.recent() == [msg]


@pytest.mark.parametrize("text", ["", "   ", "x" * 201])
def test_chat_rejects_empty_or_long(text):
    with pytest.raises(InvalidChat):
        Chat().post("abc", text)


def test_chat_keeps_last_50():
    chat = Chat()
    for i in range(60):
        chat.post("abc", str(i))
    recent = chat.recent()
    assert len(recent) == 50
    assert recent[0].text == "10" and recent[-1].text == "59"

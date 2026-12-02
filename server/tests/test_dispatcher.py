import json

import pytest
from pydantic import ValidationError

from pycampus.domain import Room
from pycampus.protocol import (
    Audience, BoardChanged, ChatPosted, CodeChanged, Dispatcher, Error, HandChanged, Join,
    LobbyStatus, Move, PlayerJoined, PlayerJumped, PlayerLeft, PlayerMoved, SeatChanged,
    SpotlightChanged, Welcome, WriteBoard, parse_client_message,
)


def send(d, sender, **msg):
    return d.dispatch(sender, json.dumps(msg))


def only(out):
    assert len(out) == 1
    return out[0]


@pytest.fixture
def room():
    return Room()


@pytest.fixture
def d(room):
    return Dispatcher(room)


@pytest.fixture
def joined(d):
    send(d, "prof", type="join", name="Prof", role="professor")
    send(d, "ana", type="join", name="Ana", role="student")
    return d


# ---------------------------------------------------------------- parsing

def test_parse_picks_the_right_class():
    assert isinstance(parse_client_message('{"type":"join","name":"A","role":"student"}'), Join)
    assert isinstance(parse_client_message('{"type":"move","position":{"x":1,"z":2}}'), Move)
    board = parse_client_message('{"type":"board","content":{"kind":"code","code":"x=1"}}')
    assert isinstance(board, WriteBoard)


@pytest.mark.parametrize("raw", [
    "not json",
    '{"type":"fly"}',
    '{"type":"join","name":"A"}',                                  # missing role
    '{"type":"join","name":"A","role":"dean"}',                     # bad role
    '{"type":"join","name":"A","role":"student","admin":true}',     # extra field
    '{"type":"move","position":{"x":"Infinity","z":0}}',            # not finite
    '{"type":"board","content":{"kind":"drawing"}}',                # not supported yet
])
def test_parse_rejects_bad_input(raw):
    with pytest.raises(ValidationError):
        parse_client_message(raw)


# ---------------------------------------------------------------- connect / join

def test_on_connect_sends_lobby_status_to_sender(d):
    out = only(d.on_connect())
    assert out.to is Audience.SENDER
    assert out.message == LobbyStatus(player_count=0, professor_taken=False, full=False)


def test_join_returns_welcome_joined_and_lobby(d):
    welcome, joined, lobby = send(d, "ana", type="join", name="Ana", role="student")
    assert isinstance(welcome.message, Welcome) and welcome.to is Audience.SENDER
    assert welcome.message.you == "ana"
    assert welcome.message.room["players"][0]["name"] == "Ana"
    assert isinstance(joined.message, PlayerJoined) and joined.to is Audience.OTHERS
    assert isinstance(lobby.message, LobbyStatus) and lobby.to is Audience.CONNECTED
    assert lobby.message.player_count == 1


def test_second_professor_gets_an_error(joined):
    out = only(send(joined, "bob", type="join", name="Bob", role="professor"))
    assert out.to is Audience.SENDER
    assert out.message.code == "professor_taken"


def test_joining_twice_is_an_error(joined):
    out = only(send(joined, "ana", type="join", name="Ana", role="student"))
    assert out.message.code == "already_joined"


# ---------------------------------------------------------------- errors

def test_bad_json_becomes_bad_message(d):
    out = only(d.dispatch("x", "{nope"))
    assert isinstance(out.message, Error) and out.message.code == "bad_message"
    assert out.to is Audience.SENDER


def test_too_large_message(d):
    out = only(d.dispatch("x", "x" * (Dispatcher.MAX_MESSAGE_BYTES + 1)))
    assert out.message.code == "too_large"


def test_action_before_join_is_not_in_room(d):
    out = only(send(d, "ghost", type="jump"))
    assert out.message.code == "not_in_room"


def test_permission_errors_come_from_room(joined):
    assert only(send(joined, "prof", type="sit", seat_index=0)).message.code == "not_allowed"
    assert only(send(joined, "ana", type="spotlight", student_id=None)).message.code == "not_allowed"


# ---------------------------------------------------------------- each message

def test_move_goes_to_others_and_is_clamped(joined):
    out = only(send(joined, "ana", type="move", position={"x": 99, "z": 0}))
    assert isinstance(out.message, PlayerMoved) and out.to is Audience.OTHERS
    assert out.message.position["x"] == 5.0


def test_move_while_seated_also_announces_standing(joined):
    send(joined, "ana", type="sit", seat_index=3)
    moved, seat = send(joined, "ana", type="move", position={"x": 0, "z": 0})
    assert isinstance(moved.message, PlayerMoved)
    assert seat.message == SeatChanged(player_id="ana", seat=None)


def test_jump(joined):
    out = only(send(joined, "ana", type="jump"))
    assert out.message == PlayerJumped(player_id="ana") and out.to is Audience.OTHERS


def test_sit_stand_and_seat_taken(joined, room):
    send(joined, "bo", type="join", name="Bo", role="student")
    out = only(send(joined, "ana", type="sit", seat_index=3))
    assert out.message == SeatChanged(player_id="ana", seat=3) and out.to is Audience.EVERYONE
    assert only(send(joined, "bo", type="sit", seat_index=3)).message.code == "seat_taken"
    assert only(send(joined, "ana", type="stand")).message == SeatChanged(player_id="ana", seat=None)
    assert room.seats[3].is_free()


def test_raise_hand(joined):
    out = only(send(joined, "ana", type="raise_hand", up=True))
    assert out.message == HandChanged(player_id="ana", up=True)


def test_chat_goes_to_everyone_trimmed(joined):
    out = only(send(joined, "ana", type="chat", text="  hi  "))
    assert isinstance(out.message, ChatPosted) and out.to is Audience.EVERYONE
    assert out.message.text == "hi"


def test_empty_chat_is_an_error(joined):
    assert only(send(joined, "ana", type="chat", text="   ")).message.code == "invalid_chat"


def test_code_goes_to_others(joined, room):
    out = only(send(joined, "ana", type="code", code="print(1)", output="1\n"))
    assert out.message == CodeChanged(player_id="ana", code="print(1)", output="1\n")
    assert out.to is Audience.OTHERS
    assert room.get("ana").code_pad.code == "print(1)"


def test_professor_writes_board(joined, room):
    out = only(send(joined, "prof", type="board", content={"kind": "code", "code": "x = 1"}))
    assert isinstance(out.message, BoardChanged) and out.to is Audience.EVERYONE
    assert out.message.content["code"] == "x = 1"
    assert room.whiteboard.to_dict()["content"]["code"] == "x = 1"


def test_professor_spotlights_student(joined):
    out = only(send(joined, "prof", type="spotlight", student_id="ana"))
    assert out.message == SpotlightChanged(student_id="ana")
    assert only(send(joined, "prof", type="spotlight", student_id="prof")).message.code == "invalid_spotlight"


# ---------------------------------------------------------------- disconnect

def test_disconnect_announces_leave_and_frees_professor(joined):
    left, lobby = joined.on_disconnect("prof")
    assert left.message == PlayerLeft(player_id="prof") and left.to is Audience.OTHERS
    assert lobby.message.professor_taken is False


def test_disconnect_before_join_says_nothing(d):
    assert d.on_disconnect("nobody") == []


def test_server_messages_serialize_with_type():
    data = json.loads(SeatChanged(player_id="a", seat=None).to_json())
    assert data == {"type": "seat_changed", "player_id": "a", "seat": None}


def test_code_error_flag_is_relayed(joined):
    out = only(send(joined, "ana", type="code", code="1/0", output="ZeroDivisionError", error=True))
    assert out.message.error is True


def test_professor_joining_shows_the_question_to_everyone(d, room):
    send(d, "ana", type="join", name="Ana", role="student")
    out = send(d, "prof", type="join", name="Dr. Kim", role="professor")
    board = [o for o in out if o.message.type == "board_changed"]
    assert len(board) == 1 and board[0].to.name == "OTHERS"
    assert board[0].message.content["code"] == room.whiteboard.content.code != ""

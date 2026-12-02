import pytest

from pycampus.domain import (
    Action, CodeContent, InvalidName, InvalidSeat, InvalidSpotlight, NotAllowed, NotInRoom,
    Player, Position, ProfessorTaken, Room, RoomFull, SeatTaken, Student, UnknownRole,
)


@pytest.fixture
def room():
    return Room()


# ---------------------------------------------------------------- joining

def test_new_room_is_empty_with_24_free_seats(room):
    assert room.is_empty()
    assert len(room.seats) == 24
    assert all(s.is_free() for s in room.seats)
    assert room.lobby_status().to_dict() == {"player_count": 0, "professor_taken": False, "full": False}


def test_join_creates_a_player(room):
    ana = room.join("  Ana ", "student")
    assert ana.name == "Ana"
    assert ana.role.name == "student"
    assert room.get(ana.id) is ana
    assert room.lobby_status().player_count == 1


def test_students_can_join_before_a_professor(room):
    room.join("Ana", "student")
    assert room.lobby_status().professor_taken is False


def test_only_one_professor(room):
    room.join("Dr. Lee", "professor")
    assert room.lobby_status().professor_taken
    with pytest.raises(ProfessorTaken):
        room.join("Dr. Kim", "professor")
    room.join("Ana", "student")  # students still welcome


def test_room_holds_a_student_per_chair_plus_the_professor(room):
    assert room.MAX_PLAYERS == len(room.seats) + 1 == 25
    for i in range(25):
        room.join(f"s{i}", "student")
    assert room.is_full() and room.lobby_status().full
    with pytest.raises(RoomFull):
        room.join("late", "student")


@pytest.mark.parametrize("name", ["", "   ", "x" * 17])
def test_names_must_be_1_to_16_characters(room, name):
    with pytest.raises(InvalidName):
        room.join(name, "student")


def test_unknown_role(room):
    with pytest.raises(UnknownRole):
        room.join("Ana", "teacher")


# ---------------------------------------------------------------- leaving

def test_professor_leaving_frees_the_slot_and_nothing_else(room):
    prof = room.join("Dr. Lee", "professor")
    ana = room.join("Ana", "student")
    room.write_board(prof, CodeContent("def add(a, b): ..."))
    room.post_chat(ana, "hi")
    room.leave(prof.id)
    assert not room.lobby_status().professor_taken
    assert room.whiteboard.content.code == "def add(a, b): ..."   # board stays
    assert len(room.chat.recent()) == 1                         # chat stays
    room.join("Dr. Kim", "professor")                           # next person can take it


def test_leaving_frees_your_seat(room):
    ana = room.join("Ana", "student")
    room.join("Ben", "student")
    room.sit(ana, 3)
    room.leave(ana.id)
    assert room.seats[3].is_free()


def test_spotlight_clears_when_that_student_leaves(room):
    prof = room.join("Dr. Lee", "professor")
    ana = room.join("Ana", "student")
    room.spotlight(prof, ana.id)
    room.leave(ana.id)
    assert room.whiteboard.spotlight_id is None


def test_room_resets_when_the_last_person_leaves(room):
    prof = room.join("Dr. Lee", "professor")
    ana = room.join("Ana", "student")
    room.sit(ana, 0)
    room.write_board(prof, CodeContent("x = 1"))
    room.post_chat(ana, "bye")
    room.leave(ana.id)
    room.leave(prof.id)
    assert room.is_empty()
    assert all(s.is_free() for s in room.seats)
    assert room.whiteboard.content.code == ""
    assert room.chat.recent() == []


def test_leaving_twice_is_harmless(room):
    ana = room.join("Ana", "student")
    assert room.leave(ana.id) is ana
    assert room.leave(ana.id) is None


# ---------------------------------------------------------------- permissions

def test_actions_from_someone_not_in_the_room_are_refused(room):
    outsider = Player("Eve", Student())
    with pytest.raises(NotInRoom):
        room.post_chat(outsider, "hi")


def test_students_cannot_spotlight_or_write_the_board(room):
    ana = room.join("Ana", "student")
    with pytest.raises(NotAllowed):
        room.spotlight(ana, ana.id)
    with pytest.raises(NotAllowed):
        room.write_board(ana, CodeContent("hack"))


def test_professor_cannot_sit_or_raise_a_hand(room):
    prof = room.join("Dr. Lee", "professor")
    with pytest.raises(NotAllowed):
        room.sit(prof, 0)
    with pytest.raises(NotAllowed):
        room.raise_hand(prof, True)


# ---------------------------------------------------------------- moving and sitting

def test_move_is_clamped_to_the_walls(room):
    ana = room.join("Ana", "student")
    pos = room.move(ana, Position(50, 0, -50, 1.0))
    assert pos == Position(room.bounds.max_x, 0, room.bounds.min_z, 1.0)
    assert ana.position == pos


def test_jump_is_allowed_for_everyone(room):
    room.jump(room.join("Ana", "student"))
    room.jump(room.join("Dr. Lee", "professor"))


def test_sit_puts_you_in_the_seat(room):
    ana = room.join("Ana", "student")
    seat = room.sit(ana, 5)
    assert ana.seat_index == 5
    assert seat.occupant_id == ana.id
    assert ana.position == seat.position


def test_one_person_per_seat(room):
    ana, ben = room.join("Ana", "student"), room.join("Ben", "student")
    room.sit(ana, 5)
    with pytest.raises(SeatTaken):
        room.sit(ben, 5)
    assert ben.seat_index is None


def test_switching_seats_frees_the_old_one(room):
    ana = room.join("Ana", "student")
    room.sit(ana, 1)
    room.sit(ana, 2)
    assert room.seats[1].is_free()
    assert room.seats[2].occupant_id == ana.id


@pytest.mark.parametrize("index", [-1, 24, 99])
def test_seat_must_exist(room, index):
    with pytest.raises(InvalidSeat):
        room.sit(room.join("Ana", "student"), index)


def test_moving_stands_you_up(room):
    ana = room.join("Ana", "student")
    room.sit(ana, 0)
    room.move(ana, Position(1, 0, 1))
    assert ana.seat_index is None
    assert room.seats[0].is_free()


def test_stand(room):
    ana = room.join("Ana", "student")
    room.sit(ana, 0)
    room.stand(ana)
    assert room.seats[0].is_free() and ana.seat_index is None


def test_raise_hand(room):
    ana = room.join("Ana", "student")
    room.raise_hand(ana, True)
    assert ana.hand_raised
    room.raise_hand(ana, False)
    assert not ana.hand_raised


# ---------------------------------------------------------------- code, board, spotlight

def test_update_code(room):
    ana = room.join("Ana", "student")
    room.update_code(ana, "print(2 + 2)", "4\n")
    assert ana.code_pad.code == "print(2 + 2)"
    assert room.snapshot()["panes"][ana.id] == {"code": "print(2 + 2)", "output": "4\n", "error": False}


def test_professor_writes_on_the_board(room):
    prof = room.join("Dr. Lee", "professor")
    room.write_board(prof, CodeContent("Write fizzbuzz", ""))
    assert room.whiteboard.content.to_dict() == {"kind": "code", "code": "Write fizzbuzz", "output": ""}


def test_spotlight_and_clear(room):
    prof = room.join("Dr. Lee", "professor")
    ana = room.join("Ana", "student")
    room.spotlight(prof, ana.id)
    assert room.whiteboard.spotlight_id == ana.id
    room.spotlight(prof, None)
    assert room.whiteboard.spotlight_id is None


def test_spotlight_needs_a_student_in_the_room(room):
    prof = room.join("Dr. Lee", "professor")
    with pytest.raises(InvalidSpotlight):
        room.spotlight(prof, "nobody")
    with pytest.raises(InvalidSpotlight):
        room.spotlight(prof, prof.id)


# ---------------------------------------------------------------- snapshot

def test_snapshot_has_everything_a_newcomer_needs(room):
    prof = room.join("Dr. Lee", "professor")
    ana = room.join("Ana", "student")
    room.sit(ana, 0)
    room.post_chat(prof, "Welcome!")
    snap = room.snapshot()
    assert {p["id"] for p in snap["players"]} == {prof.id, ana.id}
    assert snap["seats"][0]["occupant"] == ana.id
    from pycampus.domain.questions import QUESTIONS
    assert snap["whiteboard"]["content"]["code"] in QUESTIONS   # the professor's warm-up question
    assert snap["whiteboard"]["spotlight"] is None
    assert [m["text"] for m in snap["chat"]] == ["Welcome!"]


def test_internal_lists_are_protected(room):
    room.join("Ana", "student")
    room.players.clear()          # a copy, so this does nothing to the room
    room.seats.clear()
    assert len(room.players) == 1
    assert len(room.seats) == 24


def test_new_players_get_a_bevo_nobody_is_using(room):
    seen = set()
    for i in range(10):
        p = room.join(f"P{i}", "student")
        assert p.avatar.variant not in seen
        seen.add(p.avatar.variant)


def test_code_pad_keeps_error_flag(room):
    ana = room.join("Ana", "student")
    room.update_code(ana, "1/0", "ZeroDivisionError", error=True)
    assert ana.code_pad.to_dict()["error"] is True


# ------------------------------------------------------------- warm-up questions

def test_professor_walking_in_puts_a_random_question_on_the_board():
    from pycampus.domain.questions import QUESTIONS
    import random
    room = Room(rng=random.Random(1))
    room.join("Ana", "student")
    assert room.whiteboard.content.code == ""          # students alone: empty board
    room.join("Dr. Kim", "professor")
    assert room.whiteboard.content.code in QUESTIONS


def test_each_session_can_get_a_different_question():
    import random
    seen = set()
    for seed in range(30):
        room = Room(rng=random.Random(seed))
        room.join("Dr. Kim", "professor")
        seen.add(room.whiteboard.content.code)
    assert len(seen) > 1

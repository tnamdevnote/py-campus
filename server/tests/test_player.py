import random

import pytest

from pycampus.domain import (
    BEVO_VARIANTS, Action, Avatar, CodeTooLong, Player, Position, Professor, Student,
)


def test_new_player_defaults():
    p = Player("Ana", Student())
    assert len(p.id) == 8
    assert p.name == "Ana"
    assert p.avatar.variant in BEVO_VARIANTS
    assert p.position == Position()
    assert p.seat_index is None and not p.is_seated
    assert p.hand_raised is False
    assert p.code_pad.code == ""


def test_ids_are_unique():
    assert len({Player("x", Student()).id for _ in range(50)}) == 50


def test_can_asks_the_role():
    student, prof = Player("Ana", Student()), Player("Dr. Lee", Professor())
    assert student.can(Action.SIT) and not student.can(Action.SPOTLIGHT)
    assert prof.can(Action.SPOTLIGHT) and not prof.can(Action.SIT)


def test_is_professor():
    assert Player("Dr. Lee", Professor()).is_professor()
    assert not Player("Ana", Student()).is_professor()


def test_role_is_read_only():
    p = Player("Ana", Student())
    with pytest.raises(AttributeError):
        p.role = Professor()


def test_player_changes_its_own_state():
    p = Player("Ana", Student())
    p.move_to(Position(1, 0, 2, 3.14))
    p.take_seat(4)
    p.set_hand(True)
    assert p.position == Position(1, 0, 2, 3.14)
    assert p.seat_index == 4 and p.is_seated
    assert p.hand_raised
    p.leave_seat()
    assert not p.is_seated


def test_to_dict_has_what_the_browser_needs():
    p = Player("Ana", Student(), avatar=Avatar("guitar"), player_id="abc12345")
    assert p.to_dict() == {
        "id": "abc12345",
        "name": "Ana",
        "role": "student",
        "avatar": {"variant": "guitar", "index": 9},
        "position": {"x": 0.0, "y": 0.0, "z": 0.0, "ry": 0.0},
        "seat": None,
        "hand": False,
    }


def test_position_is_immutable():
    pos = Position(1, 2, 3)
    with pytest.raises(AttributeError):
        pos.x = 5


def test_avatar_random_is_a_factory():
    rng = random.Random(42)
    a = Avatar.random(rng)
    assert isinstance(a, Avatar)
    assert a.variant in BEVO_VARIANTS


def test_avatar_rejects_unknown_variant():
    with pytest.raises(ValueError):
        Avatar("unicorn")


def test_code_pad_stores_code_and_output():
    p = Player("Ana", Student())
    p.code_pad.update("print(1)", "1\n")
    assert p.code_pad.to_dict() == {"code": "print(1)", "output": "1\n", "error": False}


def test_code_pad_size_limit():
    p = Player("Ana", Student())
    with pytest.raises(CodeTooLong):
        p.code_pad.update("x" * 10_001)

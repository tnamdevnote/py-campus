import pytest

from pycampus.domain import Action, Professor, Role, Student, UnknownRole, make_role


def test_role_is_abstract():
    with pytest.raises(TypeError):
        Role()


@pytest.mark.parametrize("action", [Action.MOVE, Action.JUMP, Action.CHAT, Action.WRITE_CODE])
def test_everyone_can_do_the_basics(action):
    assert Student().can(action)
    assert Professor().can(action)


def test_only_students_sit_and_raise_hands():
    assert Student().can(Action.SIT)
    assert Student().can(Action.RAISE_HAND)
    assert not Professor().can(Action.SIT)
    assert not Professor().can(Action.RAISE_HAND)


def test_only_the_professor_writes_on_the_board_and_spotlights():
    assert Professor().can(Action.WRITE_BOARD)
    assert Professor().can(Action.SPOTLIGHT)
    assert not Student().can(Action.WRITE_BOARD)
    assert not Student().can(Action.SPOTLIGHT)


def test_make_role_from_name():
    assert make_role("student") == Student()
    assert make_role("professor") == Professor()
    assert make_role("student").name == "student"


def test_make_role_rejects_unknown_names():
    with pytest.raises(UnknownRole):
        make_role("teacher")

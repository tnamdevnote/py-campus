import pytest

from pycampus.domain import Player, Position, Seat, SeatTaken, Student


@pytest.fixture
def seat():
    return Seat(0, Position(1, 0, 2))


def test_new_seat_is_free(seat):
    assert seat.is_free()
    assert seat.occupant_id is None


def test_sit_and_stand(seat):
    ana = Player("Ana", Student())
    seat.sit(ana)
    assert not seat.is_free()
    assert seat.occupant_id == ana.id
    seat.stand()
    assert seat.is_free()


def test_one_person_per_seat(seat):
    seat.sit(Player("Ana", Student()))
    with pytest.raises(SeatTaken):
        seat.sit(Player("Ben", Student()))


def test_sitting_again_in_your_own_seat_is_fine(seat):
    ana = Player("Ana", Student())
    seat.sit(ana)
    seat.sit(ana)
    assert seat.occupant_id == ana.id


def test_occupant_is_read_only(seat):
    with pytest.raises(AttributeError):
        seat.occupant_id = "someone"

import pytest
from datetime import date, time, datetime


def compute_duration(start_time: time, end_time: time) -> int:
    """Calculate duration in minutes between start and end time."""
    start_dt = datetime.combine(datetime.min, start_time)
    end_dt = datetime.combine(datetime.min, end_time)
    delta = end_dt - start_dt
    return int(delta.total_seconds() / 60)


class TestDurationCalculation:
    def test_basic_duration(self):
        result = compute_duration(time(9, 0), time(10, 30))
        assert result == 90

    def test_full_hour(self):
        result = compute_duration(time(9, 0), time(10, 0))
        assert result == 60

    def test_half_hour(self):
        result = compute_duration(time(14, 0), time(14, 30))
        assert result == 30

    def test_multi_hour(self):
        result = compute_duration(time(9, 0), time(17, 0))
        assert result == 480  # 8 hours

    def test_with_minutes(self):
        result = compute_duration(time(9, 15), time(11, 45))
        assert result == 150  # 2h 30m

    def test_short_duration(self):
        result = compute_duration(time(10, 0), time(10, 15))
        assert result == 15

    def test_zero_duration_same_time(self):
        result = compute_duration(time(10, 0), time(10, 0))
        assert result == 0
